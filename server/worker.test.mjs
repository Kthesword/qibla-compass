import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';
import worker, { parseMessage } from './worker.mjs';

let sqlite, env, calls, answer;
const good = { id: 'a1', topic: 'problem', message: ' السهم لا يتحرك ', replyTo: '', details: 'App 1.0.0' };

beforeEach(() => {
  sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  // The part of Cloudflare's D1 interface that the server uses.
  const DB = {
    prepare: (sql) => {
      const statement = sqlite.prepare(sql);
      const make = (args) => ({
        bind: (...next) => make(next),
        run: async () => statement.run(...args),
        first: async () => statement.get(...args) ?? null,
        all: async () => ({ results: statement.all(...args) }),
      });
      return make([]);
    },
  };
  env = {
    DB, LIMITER: { limit: async () => ({ success: true }) },
    TELEGRAM_USERNAME: 'Owner', TELEGRAM_BOT_TOKEN: 'secret-token', RESEND_API_KEY: 'key', NOTIFY_EMAIL: 'me@example.com',
  };
  calls = [];
  answer = {};
  const from = (username, id) => ({ message: { chat: { type: 'private', id }, from: { username } } });
  globalThis.fetch = async (url, init) => {
    const name = String(url).split('/').at(-1);
    calls.push({ name, body: JSON.parse(init.body) });
    if (answer[name]) return answer[name]();
    return Response.json({ ok: true, result: name === 'getUpdates' ? [from('stranger', 1), from('owner', 2)] : {} });
  };
});

async function post(body, method = 'POST', path = '/messages') {
  const waiting = [];
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  const request = new Request(`https://x.test${path}`, { method, body: method === 'POST' ? text : undefined });
  const response = await worker.fetch(request, env, { waitUntil: (p) => waiting.push(p) });
  await Promise.all(waiting);
  return response.status;
}
const sent = (name) => calls.filter((call) => call.name === name);
const later = () => sqlite.exec('UPDATE messages SET telegram_next = 0 WHERE telegram_next > 0; UPDATE messages SET email_next = 0 WHERE email_next > 0');

test('saves a message, sends it to the owner on Telegram, and emails only an alert', async () => {
  assert.equal(await post(good), 200);
  const [message] = sent('sendMessage');
  assert.equal(message.body.chat_id, '2');
  assert.match(message.body.text, /السهم لا يتحرك/);
  assert.match(message.body.text, /Reply to: not given/);
  const [email] = sent('emails');
  assert.equal(email.body.to, 'me@example.com');
  assert.doesNotMatch(JSON.stringify(email.body), /السهم/);
  assert.equal(await post({ ...good, id: 'a2' }), 200);
  assert.equal(sent('getUpdates').length, 1);
});

test('the same message sent twice is saved and alerted once', async () => {
  await post(good);
  assert.equal(await post(good), 200);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM messages').get().n, 1);
  assert.equal(sent('sendMessage').length, 1);
  assert.equal(sent('emails').length, 1);
});

test('two messages at the same moment are each alerted once', async () => {
  await Promise.all([post(good), post({ ...good, id: 'a2' })]);
  assert.equal(sent('sendMessage').length, 2);
});

test('keeps messages that arrive before the keys are set, and alerts later', async () => {
  const { TELEGRAM_BOT_TOKEN, RESEND_API_KEY } = env;
  env.TELEGRAM_BOT_TOKEN = env.RESEND_API_KEY = undefined;
  assert.equal(await post(good), 200);
  assert.equal(await post({ ...good, id: 'a2' }), 200);
  assert.equal(calls.length, 0);
  Object.assign(env, { TELEGRAM_BOT_TOKEN, RESEND_API_KEY });
  await worker.scheduled({}, env);
  assert.equal(sent('sendMessage').length, 2);
  assert.equal(sent('emails').length, 1);
});

test('a failed alert is tried again and never shows the token', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  answer.sendMessage = () => Response.json({ ok: false, description: 'down' }, { status: 500 });
  answer.emails = () => new Response('', { status: 500 });
  assert.equal(await post(good), 200);
  assert.equal(log.mock.callCount(), 2);
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((call) => call.arguments)), /secret-token/);
  answer = {};
  await worker.scheduled({}, env);
  assert.equal(sent('sendMessage').length, 1, 'waits before trying again');
  later();
  await worker.scheduled({}, env);
  assert.equal(sent('sendMessage').length, 2);
  assert.equal(sent('emails').length, 2);
});

test('never sends messages to a stranger who started the bot', async (t) => {
  t.mock.method(console, 'error', () => {});
  env.TELEGRAM_USERNAME = 'someone_else';
  assert.equal(await post(good), 200);
  assert.equal(sent('sendMessage').length, 0);
});

test('refuses bad requests', async () => {
  assert.equal(await post(good, 'GET'), 405);
  assert.equal(await post(good, 'POST', '/'), 404);
  assert.equal(await post('{'), 400);
  assert.equal(await post('null'), 400);
  assert.equal(await post('x'.repeat(20_000)), 413);
  assert.equal(parseMessage(JSON.stringify({ ...good, message: '  ' })), null);
  assert.equal(parseMessage(JSON.stringify({ ...good, message: 'x'.repeat(2001) })), null);
  assert.equal(parseMessage(JSON.stringify({ ...good, topic: 'toString' })), null);
  assert.equal(parseMessage(JSON.stringify({ ...good, replyTo: 5 })), null);
  assert.equal(calls.length, 0);
});

test('limits how many messages can arrive', async () => {
  const add = sqlite.prepare("INSERT INTO messages (id, created_at, topic, message, reply_to, details) VALUES (?, ?, 'idea', 'x', '', '')");
  for (let i = 0; i < 300; i++) add.run(`old${i}`, Date.now());
  assert.equal(await post(good), 429);
  env.LIMITER.limit = async () => ({ success: false });
  assert.equal(await post(good), 429);
});
