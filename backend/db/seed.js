// Seeds two demo users with 14 days of check-in history for the demo:
// one disciplined (near-perfect streaks), one inconsistent (broken streaks,
// low weekly balance). Safe to re-run — deletes and recreates the demo
// users each time.

const bcrypt = require('bcrypt');
const { initDatabase } = require('./init');
const { users, domains, subcategories, userHabits, checkins } = require('../models/client');
const { addDays, todayStr } = require('../utils/dates');

const BCRYPT_ROUNDS = 10;
const DAYS = 14;

const DEMO_USERS = [
  {
    name: 'Ava Discipline',
    email: 'disciplined@example.com',
    password: 'password123',
    style: 'disciplined',
    label: 'Disciplined user (strong streaks)',
  },
  {
    name: 'Sam Casual',
    email: 'casual@example.com',
    password: 'password123',
    style: 'inconsistent',
    label: 'Inconsistent user (broken streaks, low balance)',
  },
];

// Two habits per domain, keyed by the subcategory seeded in 004_subcategories.sql
const HABITS_BY_DOMAIN_KEY = {
  body: ['movement', 'sleep'],
  mind: ['focus', 'learning'],
  spiritual: ['reflection', 'gratitude'],
};

const HABIT_NAMES = {
  movement: 'Morning walk',
  sleep: 'Sleep 7+ hours',
  focus: 'Deep work block',
  learning: 'Read 20 pages',
  reflection: 'Evening journal',
  gratitude: 'Gratitude note',
};

// dayIndex runs 0 (13 days ago) .. 13 (today). habitIndex runs 0..5 across
// the user's 6 habits, in domain order (movement, sleep, focus, learning,
// reflection, gratitude).
function shouldCheckIn(style, dayIndex, habitIndex) {
  if (style === 'disciplined') {
    // Everything checked in, except one realistic miss on the "sleep"
    // habit 10 days ago -- keeps every other habit's streak at a full 14.
    if (habitIndex === 1 && dayIndex === 3) return false;
    return true;
  }

  // inconsistent: roughly 1-in-3 coverage, staggered per habit so streaks
  // never chain for more than a day or two.
  return (dayIndex + habitIndex * 2) % 3 === 0;
}

function wipeExistingDemoUsers() {
  for (const demo of DEMO_USERS) {
    const existing = users.findOne({ email: demo.email });
    if (existing) {
      users.deleteById(existing.id); // FK cascades: user_habits -> checkins
    }
  }
}

function seed() {
  initDatabase(); // no-op if migrations already applied
  wipeExistingDemoUsers();

  const allDomains = domains.find({}, { orderBy: 'id' });
  const allSubcategories = subcategories.find({}, { orderBy: 'id' });
  const today = todayStr();

  for (const demo of DEMO_USERS) {
    const passwordHash = bcrypt.hashSync(demo.password, BCRYPT_ROUNDS);
    const user = users.create({
      name: demo.name,
      email: demo.email,
      password_hash: passwordHash,
    });

    const habitRecords = [];
    let habitIndex = 0;

    for (const domain of allDomains) {
      const subKeys = HABITS_BY_DOMAIN_KEY[domain.key] || [];

      for (const subKey of subKeys) {
        const sub = allSubcategories.find(
          (s) => s.domain_id === domain.id && s.key === subKey
        );

        const habit = userHabits.create({
          user_id: user.id,
          domain_id: domain.id,
          subcategory_id: sub ? sub.id : null,
          name: HABIT_NAMES[subKey],
        });

        habitRecords.push({ habit, habitIndex });
        habitIndex += 1;
      }
    }

    for (let dayIndex = 0; dayIndex < DAYS; dayIndex += 1) {
      const date = addDays(today, -(DAYS - 1 - dayIndex));

      for (const { habit, habitIndex: hIdx } of habitRecords) {
        if (shouldCheckIn(demo.style, dayIndex, hIdx)) {
          checkins.create({
            user_habit_id: habit.id,
            user_id: user.id,
            domain_id: habit.domain_id,
            date,
          });
        }
      }
    }

    console.log(`Seeded ${habitRecords.length} habits x ${DAYS} days for ${demo.email}`);
  }

  console.log('\nDemo login credentials:');
  for (const demo of DEMO_USERS) {
    console.log(`  ${demo.label}: ${demo.email} / ${demo.password}`);
  }
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
