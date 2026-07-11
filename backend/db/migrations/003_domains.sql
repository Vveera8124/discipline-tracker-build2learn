-- Fixed domain lookup table: Body, Mind, Spiritual

CREATE TABLE IF NOT EXISTS domains (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO domains (key, name) VALUES
  ('body', 'Body'),
  ('mind', 'Mind'),
  ('spiritual', 'Spiritual');
