# Contact server

A small Cloudflare Worker that receives messages from the app's **Contact us** screen. It saves each one in a D1 database, sends it to the developer through a Telegram bot, and sends an email that says a message arrived. Alerts that fail are tried again every 15 minutes.

## Secrets

Set these in the Cloudflare dashboard under **Workers & Pages > qibla-contact > Settings > Variables and Secrets**. Never put them in this repo.

| Secret | What it is |
|---|---|
| `TELEGRAM_BOT_TOKEN` | The token @BotFather gives for the bot |
| `RESEND_API_KEY` | A Resend key with sending access only |
| `NOTIFY_EMAIL` | Where the email alert goes; must be the Resend account's own address |

The bot only writes to the Telegram account named in `TELEGRAM_USERNAME` in `wrangler.jsonc`, after that account presses **Start** in the bot.

## Commands

Run the tests from the main folder, and the others from this one:

```
node --test server/worker.test.mjs
npx wrangler d1 execute qibla-contact --remote --file schema.sql
npx wrangler deploy
```
