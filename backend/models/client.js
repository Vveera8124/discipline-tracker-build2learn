const db = require('../db/database');
const ModelClient = require('./base');

const users = new ModelClient(db, 'users');
const habits = new ModelClient(db, 'habits');
const habitLogs = new ModelClient(db, 'habit_logs');

module.exports = {
  users,
  habits,
  habitLogs,
};
