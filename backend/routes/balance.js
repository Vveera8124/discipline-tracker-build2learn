const express = require('express');
const { domains, userHabits, checkins } = require('../models/client');
const { requireAuth } = require('../middleware/auth');
const { todayStr, addDays } = require('../utils/dates');

const router = express.Router();
const WINDOW_DAYS = 7;

router.get('/weekly', requireAuth, (req, res) => {
  const today = todayStr();
  const windowStart = addDays(today, -(WINDOW_DAYS - 1));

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
      date: { gte: windowStart, lte: today },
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
    window: { start: windowStart, end: today, days: WINDOW_DAYS },
    domains: perDomain,
    overall_balance_pct: overall,
  });
});

module.exports = router;
