const db = require('../db/database');
const ModelClient = require('./base');

const users = new ModelClient(db, 'users');
const habits = new ModelClient(db, 'habits');
const habitLogs = new ModelClient(db, 'habit_logs');
const revokedTokens = new ModelClient(db, 'revoked_tokens');
const domains = new ModelClient(db, 'domains');
const subcategories = new ModelClient(db, 'subcategories');
const userHabits = new ModelClient(db, 'user_habits');
const checkins = new ModelClient(db, 'checkins');

module.exports = {
  users,
  habits,
  habitLogs,
  revokedTokens,
  domains,
  subcategories,
  userHabits,
  checkins,
};
