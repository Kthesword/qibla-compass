// Receives messages from the app's Contact us screen, saves them, and alerts the developer.
// Telegram gets the message itself; email only says that one arrived.

const TOPICS = { problem: 'Problem', idea: 'Idea', question: 'Question' };
const MAX_BYTES = 16_000;
const MAX_PER_DAY = 300;
const DAY = 24 * 60 * 60 * 1000;
const RETRY = 5 * 60 * 1000;

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname !== '/messages') return reply(404, 'not_found');
    if (request.method !== 'POST') return reply(405, 'method_not_allowed');

    // The address is only used for this limit; it is never saved.
    const { success } = await env.LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
    if (!success) return reply(429, 'too_many');

    const text = await readLimited(request);
    if (text == null) return reply(413, 'too_large');
    const message = parseMessage(text);
    if (!message) return reply(400, 'invalid');

    const now = Date.now();
    const today = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE created_at > ?').bind(now - DAY).first();
    if (today.n >= MAX_PER_DAY) return reply(429, 'too_many');

    // A retry after a lost reply has the same id, so it is saved once.
    await env.DB.prepare('INSERT OR IGNORE INTO messages (id, created_at, topic, message, reply_to, details) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(message.id, now, message.topic, message.message, message.replyTo, message.details)
      .run();

    ctx.waitUntil(alertDeveloper(env));
    return reply(200);
  },

  /** Tries again for alerts that failed, or that arrived before the keys were set. */
  async scheduled(_event, env) {
    await alertDeveloper(env);
  },
};

function reply(status, error) {
  return Response.json(error ? { ok: false, error } : { ok: true }, { status });
}

/** The body as text, or null once it passes the size limit. */
async function readLimited(request) {
  if (!request.body) return '';
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return new Blob(chunks).text();
}

export function parseMessage(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const field = (name, max) => {
    const value = data?.[name] ?? '';
    return typeof value === 'string' && value.length <= max ? value.trim() : null;
  };
  const id = field('id', 64);
  const topic = field('topic', 20);
  const message = field('message', 2000);
  const replyTo = field('replyTo', 200);
  const details = field('details', 300);
  if (!id || !message || replyTo == null || details == null || topic == null || !Object.hasOwn(TOPICS, topic)) return null;
  return { id, topic, message, replyTo, details };
}

async function alertDeveloper(env) {
  const results = await Promise.allSettled([sendTelegram(env), sendEmail(env)]);
  for (const { reason } of results) {
    if (reason) console.error(JSON.stringify({ event: 'alert_failed', error: String(reason.message ?? reason) }));
  }
}

/** Takes the messages due for an alert, so that two requests at once don't both send it. */
async function claim(env, column, limit) {
  const now = Date.now();
  const { results } = await env.DB.prepare(
    `UPDATE messages SET ${column} = ? WHERE id IN
      (SELECT id FROM messages WHERE ${column} <= ? ORDER BY created_at LIMIT ?) RETURNING *`,
  ).bind(now + RETRY, now, limit).all();
  return results.sort((a, b) => a.created_at - b.created_at);
}

async function markSent(env, column, rows) {
  await env.DB.prepare(`UPDATE messages SET ${column} = NULL WHERE id IN (SELECT value FROM json_each(?))`)
    .bind(JSON.stringify(rows.map((row) => row.id)))
    .run();
}

async function sendTelegram(env) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  const chat = await findChat(env);
  for (const row of await claim(env, 'telegram_next', 20)) {
    const lines = [`${TOPICS[row.topic]} from a Qibla Compass user`, '', row.message, ''];
    lines.push(`Reply to: ${row.reply_to || 'not given'}`, row.details);
    await telegram(env, 'sendMessage', {
      chat_id: chat,
      text: lines.join('\n'),
      link_preview_options: { is_disabled: true },
    });
    await markSent(env, 'telegram_next', [row]);
  }
}

/** The developer's chat with the bot, found by username once they press Start. */
async function findChat(env) {
  const saved = await env.DB.prepare("SELECT value FROM settings WHERE name = 'telegram_chat'").first();
  if (saved) return saved.value;

  const owner = env.TELEGRAM_USERNAME.toLowerCase();
  const updates = await telegram(env, 'getUpdates', { allowed_updates: ['message'] });
  const chat = updates.map((update) => update.message)
    .find((message) => message?.chat.type === 'private' && message.from?.username?.toLowerCase() === owner)?.chat.id;
  if (!chat) throw new Error('Telegram: the developer has not pressed Start in the bot in the last day');
  await env.DB.prepare("INSERT OR REPLACE INTO settings (name, value) VALUES ('telegram_chat', ?)").bind(String(chat)).run();
  return String(chat);
}

/** Errors never include the address, because it contains the bot's token. */
async function telegram(env, method, body) {
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${response.status} ${data.description}`);
  return data.result;
}

async function sendEmail(env) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return;
  const rows = await claim(env, 'email_next', 100);
  if (!rows.length) return;
  const subject = rows.length === 1 ? 'New message from a Qibla Compass user' : `${rows.length} new messages from Qibla Compass users`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Qibla Compass <onboarding@resend.dev>',
      to: env.NOTIFY_EMAIL,
      subject,
      text: `${subject}.\n\nOpen your Telegram bot to read it.`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend: ${response.status}`);
  await markSent(env, 'email_next', rows);
}
