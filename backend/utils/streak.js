const { addDays } = require('./dates');

// Counts consecutive checked-in days ending today (or yesterday, so a streak
// isn't lost until the day is actually over). `dates` is checkin dates for a
// single habit, in any order.
function computeStreak(dates, today) {
  const set = new Set(dates);

  let cursor = set.has(today) ? today : addDays(today, -1);
  if (!set.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

module.exports = { computeStreak };
