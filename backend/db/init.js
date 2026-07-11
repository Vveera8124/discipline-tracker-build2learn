const { runMigrations } = require('./migrate');

function initDatabase() {
  runMigrations();
  console.log('Database initialized');
}

module.exports = { initDatabase };
