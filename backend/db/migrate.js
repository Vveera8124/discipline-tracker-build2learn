const fs = require('fs');
const path = require('path');
const db = require('./database');

function ensureMigrationsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
}

function getAppliedMigrations() {
  return new Set(
    db.prepare('SELECT name FROM _migrations').all().map((row) => row.name)
  );
}

function runMigrations() {
  ensureMigrationsTable();

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const applied = getAppliedMigrations();
  let count = 0;

  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.exec(sql);
    db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file);
    console.log(`Applied migration: ${file}`);
    count += 1;
  }

  if (count === 0) {
    console.log('No pending migrations');
  }

  return count;
}

if (require.main === module) {
  runMigrations();
  console.log('Migrations complete');
}

module.exports = { runMigrations };
