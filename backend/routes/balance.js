const express = require('express');
const { domains, userHabits, checkins } = require('../models/client');
const { requireAuth } = require('../middleware/auth');
const { todayStr, addDays, isValidDate } = require('../utils/dates');

const router = express.Router();
const WINDOW_DAYS = 7;

// Weekly filter: defaults to the rolling 7-day window ending today, or pass
// ?start=YYYY-MM-DD to view the 7-day window beginning on any date.
router.get('/weekly', requireAuth, (req, res) => {
  const { start } = req.query;

  if (start !== undefined && !isValidDate(start)) {
    return res.status(400).json({ error: 'start must be YYYY-MM-DD' });
  }

  const windowStart = start !== undefined ? start : addDays(todayStr(), -(WINDOW_DAYS - 1));
  const windowEnd = addDays(windowStart, WINDOW_DAYS - 1);

  const allDomains = domains.find({}, { orderBy: 'id' });

  const perDomain = allDomains.map((domain) => {
    const activeHabits = userHabits.count({
      user_id: req.userId,
      domain_id: domain.id,
      is_active: 1,
    });

    if (activeHabits === 0) {
      return { domain_id: domain.id, key: domain.key, name: domain.name, active_habits: 0, balance_pct: null };
    }

    const completed = checkins.count({
      user_id: req.userId,
      domain_id: domain.id,
      date: { gte: windowStart, lte: windowEnd },
    });

    const balancePct = Math.min(100, Math.round((completed / (activeHabits * WINDOW_DAYS)) * 100));

    return {
      domain_id: domain.id,
      key: domain.key,
      name: domain.name,
      active_habits: activeHabits,
      balance_pct: balancePct,
    };
  });

  const scored = perDomain.filter((d) => d.balance_pct !== null);
  const overall = scored.length === 0
    ? 0
    : Math.round(scored.reduce((sum, d) => sum + d.balance_pct, 0) / scored.length);

  return res.json({
    window: { start: windowStart, end: windowEnd, days: WINDOW_DAYS },
    domains: perDomain,
    overall_balance_pct: overall,
  });
});

module.exports = router;
