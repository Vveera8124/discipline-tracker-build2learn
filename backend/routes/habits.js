const express = require('express');
const { domains, subcategories, userHabits, checkins } = require('../models/client');
const { requireAuth } = require('../middleware/auth');
const { todayStr, addDays } = require('../utils/dates');
const { computeStreak } = require('../utils/streak');

const router = express.Router();
router.use(requireAuth);

function validateDomainAndSubcategory(domainId, subcategoryId) {
  if (!domains.findById(domainId)) {
    return 'domain_id does not exist';
  }

  if (subcategoryId !== undefined && subcategoryId !== null) {
    const sub = subcategories.findById(subcategoryId);
    if (!sub || sub.domain_id !== domainId) {
      return 'subcategory_id does not exist under the given domain_id';
    }
  }

  return null;
}

function loadOwnedHabit(req, res) {
  const habit = userHabits.findById(Number(req.params.id));
  if (!habit || habit.user_id !== req.userId) {
    res.status(404).json({ error: 'Habit not found' });
    return null;
  }
  return habit;
}

router.get('/', (req, res) => {
  const habits = userHabits.find({ user_id: req.userId }, { orderBy: 'created_at DESC' });
  return res.json(habits);
});

// Day-wise view: defaults to today, or pass ?date=YYYY-MM-DD for any single day.
router.get('/today', (req, res) => {
  const date = req.query.date || todayStr();

  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  }

  const habits = userHabits.find(
    { user_id: req.userId, is_active: 1 },
    { orderBy: 'domain_id' }
  );
  const dayCheckins = checkins.find({ user_id: req.userId, date });
  const checkedInHabitIds = new Set(dayCheckins.map((c) => c.user_habit_id));

  return res.json(
    habits.map((habit) => ({
      ...habit,
      checked_in: checkedInHabitIds.has(habit.id),
    }))
  );
});

router.get('/activity', (req, res) => {
  const today = todayStr();
  const days = Math.min(371, Math.max(7, Number(req.query.days) || 371));
  const start = addDays(today, -(days - 1));

  const activeHabits = userHabits.count({
    user_id: req.userId,
    is_active: 1,
  });

  const checkinRows = checkins.find({
    user_id: req.userId,
    date: { gte: start, lte: today },
  });

  const countByDate = new Map();
  for (const row of checkinRows) {
    countByDate.set(row.date, (countByDate.get(row.date) ?? 0) + 1);
  }

  const activity = [];
  for (let offset = 0; offset < days; offset += 1) {
    const date = addDays(start, offset);
    const completed = countByDate.get(date) ?? 0;
    const percentage = activeHabits > 0
      ? Math.min(100, Math.round((completed / activeHabits) * 100))
      : null;

    activity.push({
      date,
      completed,
      total: activeHabits,
      percentage,
    });
  }

  return res.json({
    start,
    end: today,
    days,
    active_habits: activeHabits,
    activity,
  });
});

router.post('/', (req, res) => {
  const { name, domain_id: domainId, subcategory_id: subcategoryId } = req.body || {};

  if (!name || !domainId) {
    return res.status(400).json({ error: 'name and domain_id are required' });
  }

  const validationError = validateDomainAndSubcategory(domainId, subcategoryId ?? null);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const habit = userHabits.create({
    user_id: req.userId,
    domain_id: domainId,
    subcategory_id: subcategoryId ?? null,
    name,
  });

  return res.status(201).json(habit);
});

router.patch('/:id', (req, res) => {
  const habit = loadOwnedHabit(req, res);
  if (!habit) return undefined;

  const { name, domain_id: domainId, subcategory_id: subcategoryId, is_active: isActive } = req.body || {};

  const nextDomainId = domainId ?? habit.domain_id;
  const nextSubcategoryId = subcategoryId === undefined ? habit.subcategory_id : subcategoryId;

  if (domainId !== undefined || subcategoryId !== undefined) {
    const validationError = validateDomainAndSubcategory(nextDomainId, nextSubcategoryId);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }
  }

  const updates = {};
  if (name !== undefined) updates.name = name;
  if (domainId !== undefined) updates.domain_id = domainId;
  if (subcategoryId !== undefined) updates.subcategory_id = subcategoryId;
  if (isActive !== undefined) updates.is_active = isActive ? 1 : 0;

  if (Object.keys(updates).length > 0) {
    userHabits.updateById(habit.id, updates);
  }

  return res.json(userHabits.findById(habit.id));
});

router.delete('/:id', (req, res) => {
  const habit = loadOwnedHabit(req, res);
  if (!habit) return undefined;

  userHabits.deleteById(habit.id);
  return res.status(204).send();
});

router.post('/:id/checkins', (req, res) => {
  const habit = loadOwnedHabit(req, res);
  if (!habit) return undefined;

  const date = (req.body && req.body.date) || todayStr();
  const existing = checkins.findOne({ user_habit_id: habit.id, date });
  if (existing) {
    return res.status(200).json(existing);
  }

  const checkin = checkins.create({
    user_habit_id: habit.id,
    user_id: req.userId,
    domain_id: habit.domain_id,
    date,
  });

  return res.status(201).json(checkin);
});

// Date-range view of a habit's check-ins: ?from=YYYY-MM-DD&to=YYYY-MM-DD
// (either or both optional; omit both for the full history).
router.get('/:id/checkins', (req, res) => {
  const habit = loadOwnedHabit(req, res);
  if (!habit) return undefined;

  const { from, to } = req.query;

  if (from !== undefined && !isValidDate(from)) {
    return res.status(400).json({ error: 'from must be YYYY-MM-DD' });
  }
  if (to !== undefined && !isValidDate(to)) {
    return res.status(400).json({ error: 'to must be YYYY-MM-DD' });
  }

  const where = { user_habit_id: habit.id };
  if (from !== undefined || to !== undefined) {
    where.date = {};
    if (from !== undefined) where.date.gte = from;
    if (to !== undefined) where.date.lte = to;
  }

  const rows = checkins.find(where, { orderBy: 'date DESC' });
  return res.json(rows);
});

router.get('/:id/streak', (req, res) => {
  const habit = loadOwnedHabit(req, res);
  if (!habit) return undefined;

  const rows = checkins.find({ user_habit_id: habit.id });
  const streak = computeStreak(rows.map((row) => row.date), todayStr());

  return res.json({ habit_id: habit.id, streak });
});

module.exports = router;
