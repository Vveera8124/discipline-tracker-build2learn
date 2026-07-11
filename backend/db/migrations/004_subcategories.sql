-- Seedable subcategories per domain

CREATE TABLE IF NOT EXISTS subcategories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain_id INTEGER NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(domain_id, key)
);

INSERT INTO subcategories (domain_id, key, name)
SELECT id, 'movement', 'Movement' FROM domains WHERE key = 'body'
UNION ALL
SELECT id, 'sleep', 'Sleep' FROM domains WHERE key = 'body'
UNION ALL
SELECT id, 'nutrition', 'Nutrition' FROM domains WHERE key = 'body'
UNION ALL
SELECT id, 'focus', 'Focus / Deep Work' FROM domains WHERE key = 'mind'
UNION ALL
SELECT id, 'learning', 'Learning' FROM domains WHERE key = 'mind'
UNION ALL
SELECT id, 'rest', 'Rest / Recovery' FROM domains WHERE key = 'mind'
UNION ALL
SELECT id, 'reflection', 'Reflection' FROM domains WHERE key = 'spiritual'
UNION ALL
SELECT id, 'gratitude', 'Gratitude' FROM domains WHERE key = 'spiritual'
UNION ALL
SELECT id, 'connection', 'Connection' FROM domains WHERE key = 'spiritual';
