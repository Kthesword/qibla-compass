-- Messages sent from the app's Contact us screen.
-- telegram_next / email_next: when to try that alert next (ms); NULL once it is sent.
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  reply_to TEXT NOT NULL,
  details TEXT NOT NULL,
  telegram_next INTEGER DEFAULT 0,
  email_next INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS messages_created ON messages (created_at);
CREATE INDEX IF NOT EXISTS messages_telegram ON messages (telegram_next);
CREATE INDEX IF NOT EXISTS messages_email ON messages (email_next);

CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
