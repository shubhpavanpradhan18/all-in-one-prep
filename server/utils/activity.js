const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');

// Daily activity for the dashboard: today's count against a goal, the
// current and best streak of practice days, and a calendar of recent days.
// Days follow the college's time zone, so "today" ends at local midnight.

const TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const DAILY_GOAL = 10;
const CALENDAR_DAYS = 84; // 12 weeks

// YYYY-MM-DD for a Date in the given time zone.
function dayKey(date, timeZone = TIMEZONE) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function shiftDay(key, by) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

// Streaks from a set of active day keys. The current streak still counts if
// today has no practice yet but yesterday does, so it doesn't look broken
// first thing in the morning.
function computeStreaks(activeDays, today) {
  const set = new Set(activeDays);
  let start = set.has(today) ? today : shiftDay(today, -1);
  let current = 0;
  while (set.has(start)) { current++; start = shiftDay(start, -1); }
  const sorted = [...set].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) { run = prev && shiftDay(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return { current, best };
}

async function getActivity(userId, now = new Date()) {
  const today = dayKey(now);
  const rows = await Attempt.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$attemptedAt', timezone: TIMEZONE } },
        count: { $sum: 1 },
        correct: { $sum: { $cond: ['$isCorrect', 1, 0] } },
      },
    },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r]));
  const days = [];
  for (let i = CALENDAR_DAYS - 1; i >= 0; i--) {
    const date = shiftDay(today, -i);
    const r = byDay.get(date);
    days.push({ date, count: r ? r.count : 0, correct: r ? r.correct : 0 });
  }
  const streak = computeStreaks(rows.map((r) => r._id), today);
  const t = byDay.get(today);
  return {
    today: { date: today, count: t ? t.count : 0, correct: t ? t.correct : 0 },
    goal: DAILY_GOAL,
    streak: streak.current,
    bestStreak: streak.best,
    activeDays: rows.length,
    days,
  };
}

module.exports = { getActivity, computeStreaks, dayKey, shiftDay, DAILY_GOAL };
