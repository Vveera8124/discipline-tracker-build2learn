-- Daily check-ins. Row existence = completed. domain_id is denormalized from
-- the habit at write time so weekly-balance queries stay single-table.

CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_habit_id INTEGER NOT NULL REFERENCES user_habits(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain_id INTEGER NOT NULL REFERENCES domains(id),
  date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_habit_id, date)
);

CREATE INDEX IF NOT EXISTS idx_checkins_user_habit_id ON checkins(user_habit_id);
CREATE INDEX IF NOT EXISTS idx_checkins_user_id_date ON checkins(user_id, date);
CREATE INDEX IF NOT EXISTS idx_checkins_domain_id_date ON checkins(domain_id, date);
