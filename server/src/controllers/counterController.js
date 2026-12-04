import { v4 as uuidv4 } from 'uuid';
import { Counter } from '../models/Counter.js';
import { CounterEvent } from '../models/CounterEvent.js';
import { ActivityLog } from '../models/ActivityLog.js';

/**
 * Return today's date in YYYY-MM-DD format (UTC).
 */
function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Validate that a value is a real calendar date in YYYY-MM-DD format.
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Validate a hex (#RGB / #RRGGBB) or named color string.
 */
function isValidColor(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length === 0) return false;
  if (trimmed.startsWith('#')) {
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed);
  }
  return trimmed.length <= 50;
}

/**
 * Parse YYYY-MM-DD into a UTC Date at midnight.
 */
function parseDateUTC(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * Add `days` (positive or negative) to a YYYY-MM-DD string in UTC.
 */
function addDays(dateStr, days) {
  const dt = parseDateUTC(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Compute Monday-Sunday bounds and ISO week string (YYYY-Www) for a YYYY-MM-DD date.
 */
function getWeekInfo(dateStr) {
  const dt = parseDateUTC(dateStr);
  const dayOfWeek = dt.getUTCDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const startDate = addDays(dateStr, diffToMonday);
  const endDate = addDays(startDate, 6);

  // ISO week-year and week number are determined by the Thursday of the week
  const thursdayStr = addDays(startDate, 3);
  const thursday = parseDateUTC(thursdayStr);
  const isoYear = thursday.getUTCFullYear();
  const jan1 = new Date(Date.UTC(isoYear, 0, 1));
  const dayOfYear = Math.floor((thursday - jan1) / 86400000) + 1;
  const isoWeek = Math.ceil(dayOfYear / 7);
  const week = `${isoYear}-W${String(isoWeek).padStart(2, '0')}`;

  return { week, start_date: startDate, end_date: endDate };
}

/**
 * Persist an ActivityLog entry for counter actions without sensitive content fields.
 */
async function logCounterActivity(action, metadata, timestamp = new Date()) {
  const log = new ActivityLog({
    log_id: `log_${uuidv4()}`,
    action,
    metadata,
    timestamp,
  });
  await log.save();
}

/**
 * GET /api/counters?date=YYYY-MM-DD&q=...
 * List all active counters with day_count, day_events, total_count, and last_incremented_at.
 */
export async function getCounters(req, res) {
  try {
    const { date, q } = req.query || {};

    if (date !== undefined && date !== '' && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    }

    const targetDate = date || getTodayDateString();

    let counters = await Counter.find({ deleted: false }).sort({ created_at: 1 });

    if (typeof q === 'string' && q.trim().length > 0) {
      const needle = q.trim().toLowerCase();
      counters = counters.filter(
        (c) =>
          c.name.toLowerCase().includes(needle) ||
          (c.description && c.description.toLowerCase().includes(needle))
      );
    }

    if (counters.length === 0) {
      return res.json([]);
    }

    const counterIds = counters.map((c) => c.counter_id);
    const events = await CounterEvent.find({ counter_id: { $in: counterIds } }).sort({
      timestamp: -1,
    });

    const statsByCounter = new Map();
    for (const id of counterIds) {
      statsByCounter.set(id, {
        day_count: 0,
        day_events: [],
        total_count: 0,
        last_incremented_at: null,
      });
    }

    for (const ev of events) {
      const stats = statsByCounter.get(ev.counter_id);
      if (!stats) continue;

      stats.total_count += ev.delta;
      if (stats.last_incremented_at === null) {
        stats.last_incremented_at = ev.timestamp;
      }
      if (ev.date === targetDate) {
        stats.day_count += ev.delta;
        stats.day_events.push({
          event_id: ev.event_id,
          counter_id: ev.counter_id,
          date: ev.date,
          delta: ev.delta,
          note: ev.note,
          timestamp: ev.timestamp,
        });
      }
    }

    const result = counters.map((c) => {
      const stats = statsByCounter.get(c.counter_id);
      return {
        ...c.toObject(),
        ...stats,
      };
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching counters:', error);
    res.status(500).json({ error: 'Failed to fetch counters.' });
  }
}

/**
 * POST /api/counters
 * Create a new counter. Body: { name, description, color, icon, date }
 */
export async function createCounter(req, res) {
  try {
    const { name, description, color, icon, date } = req.body || {};

    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Counter name is required.' });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ error: 'Counter name must be at most 100 characters.' });
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || description.trim().length > 500) {
        return res.status(400).json({ error: 'Description must be a string of at most 500 characters.' });
      }
    }

    if (color !== undefined && !isValidColor(color)) {
      return res.status(400).json({ error: 'Invalid color format.' });
    }

    if (icon !== undefined && (typeof icon !== 'string' || icon.trim().length === 0)) {
      return res.status(400).json({ error: 'Icon must be a non-empty string.' });
    }

    if (date !== undefined && date !== '' && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    }

    const targetDate = date || getTodayDateString();
    const now = new Date();
    const counterId = `cnt_${uuidv4()}`;

    const counter = new Counter({
      counter_id: counterId,
      name: name.trim(),
      description: description !== undefined ? description.trim() : '',
      color: color !== undefined ? color.trim() : '#10b981',
      icon: icon !== undefined ? icon.trim() : 'flame',
      created_date: targetDate,
      deleted: false,
      created_at: now,
      updated_at: now,
    });

    await counter.save();

    await logCounterActivity(
      'ADD_COUNTER',
      { counter_id: counterId, created_date: targetDate },
      now
    );

    res.status(201).json({
      ...counter.toObject(),
      day_count: 0,
      day_events: [],
      total_count: 0,
      last_incremented_at: null,
    });
  } catch (error) {
    console.error('Error creating counter:', error);
    res.status(500).json({ error: 'Failed to create counter.' });
  }
}

/**
 * PUT /api/counters/:id
 * Update counter metadata. Body: { name, description, color, icon }
 */
export async function updateCounter(req, res) {
  try {
    const { id } = req.params;
    const { name, description, color, icon } = req.body || {};

    const counter = await Counter.findOne({ counter_id: id, deleted: false });
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found.' });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({ error: 'Counter name cannot be empty.' });
      }
      if (name.trim().length > 100) {
        return res.status(400).json({ error: 'Counter name must be at most 100 characters.' });
      }
      counter.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || description.trim().length > 500) {
        return res.status(400).json({ error: 'Description must be a string of at most 500 characters.' });
      }
      counter.description = description.trim();
    }

    if (color !== undefined) {
      if (!isValidColor(color)) {
        return res.status(400).json({ error: 'Invalid color format.' });
      }
      counter.color = color.trim();
    }

    if (icon !== undefined) {
      if (typeof icon !== 'string' || icon.trim().length === 0) {
        return res.status(400).json({ error: 'Icon must be a non-empty string.' });
      }
      counter.icon = icon.trim();
    }

    const now = new Date();
    counter.updated_at = now;
    await counter.save();

    await logCounterActivity('EDIT_COUNTER', { counter_id: id }, now);

    res.json(counter);
  } catch (error) {
    console.error('Error updating counter:', error);
    res.status(500).json({ error: 'Failed to update counter.' });
  }
}

/**
 * DELETE /api/counters/:id
 * Soft delete a counter.
 */
export async function deleteCounter(req, res) {
  try {
    const { id } = req.params;

    const counter = await Counter.findOne({ counter_id: id, deleted: false });
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found.' });
    }

    const now = new Date();
    counter.deleted = true;
    counter.updated_at = now;
    await counter.save();

    await logCounterActivity('DELETE_COUNTER', { counter_id: id }, now);

    res.json({ message: 'Counter deleted successfully.', counter_id: id });
  } catch (error) {
    console.error('Error deleting counter:', error);
    res.status(500).json({ error: 'Failed to delete counter.' });
  }
}

/**
 * POST /api/counters/:id/increment
 * Record an increment event for a counter. Body: { date, delta, note }
 */
export async function incrementCounter(req, res) {
  try {
    const { id } = req.params;
    const { date, delta, note } = req.body || {};

    if (!isValidDateString(date)) {
      return res.status(400).json({ error: 'Valid date is required in YYYY-MM-DD format.' });
    }

    let resolvedDelta = 1;
    if (delta !== undefined) {
      if (typeof delta !== 'number' || !Number.isInteger(delta) || delta < 1) {
        return res.status(400).json({ error: 'Delta must be an integer >= 1.' });
      }
      resolvedDelta = delta;
    }

    let resolvedNote = '';
    if (note !== undefined) {
      if (typeof note !== 'string' || note.trim().length > 300) {
        return res.status(400).json({ error: 'Note must be a string of at most 300 characters.' });
      }
      resolvedNote = note.trim();
    }

    const counter = await Counter.findOne({ counter_id: id, deleted: false });
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found.' });
    }

    const now = new Date();
    const event = new CounterEvent({
      event_id: `cevt_${uuidv4()}`,
      counter_id: id,
      date,
      delta: resolvedDelta,
      note: resolvedNote,
      timestamp: now,
    });

    await event.save();

    await logCounterActivity(
      'INCREMENT_COUNTER',
      { counter_id: id, date, delta: resolvedDelta },
      now
    );

    const allEvents = await CounterEvent.find({ counter_id: id });
    let dayCount = 0;
    let totalCount = 0;
    for (const ev of allEvents) {
      totalCount += ev.delta;
      if (ev.date === date) {
        dayCount += ev.delta;
      }
    }

    res.status(201).json({
      event,
      counter_id: id,
      date,
      day_count: dayCount,
      total_count: totalCount,
    });
  } catch (error) {
    console.error('Error incrementing counter:', error);
    res.status(500).json({ error: 'Failed to increment counter.' });
  }
}

/**
 * GET /api/counters/:id/analytics?date=YYYY-MM-DD
 * Detailed analytics for a single counter.
 */
export async function getCounterAnalytics(req, res) {
  try {
    const { id } = req.params;
    const { date } = req.query || {};

    if (date !== undefined && date !== '' && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    }

    const referenceDate = date || getTodayDateString();

    const counter = await Counter.findOne({ counter_id: id, deleted: false });
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found.' });
    }

    const allEvents = await CounterEvent.find({ counter_id: id }).sort({ timestamp: -1 });

    const refWeek = getWeekInfo(referenceDate);
    const refMonth = referenceDate.slice(0, 7);
    const refYear = referenceDate.slice(0, 4);

    let allTime = 0;
    let selectedDateCount = 0;
    let thisWeek = 0;
    let thisMonth = 0;
    let thisYear = 0;

    const dayMap = new Map();
    const weekMap = new Map();
    const monthMap = new Map();
    const yearMap = new Map();

    for (const ev of allEvents) {
      const d = ev.date;
      const val = ev.delta;

      allTime += val;
      if (d === referenceDate) selectedDateCount += val;
      if (d >= refWeek.start_date && d <= refWeek.end_date) thisWeek += val;
      if (d.slice(0, 7) === refMonth) thisMonth += val;
      if (d.slice(0, 4) === refYear) thisYear += val;

      dayMap.set(d, (dayMap.get(d) || 0) + val);

      const wk = getWeekInfo(d);
      if (!weekMap.has(wk.week)) {
        weekMap.set(wk.week, {
          week: wk.week,
          start_date: wk.start_date,
          end_date: wk.end_date,
          count: 0,
        });
      }
      weekMap.get(wk.week).count += val;

      const mo = d.slice(0, 7);
      monthMap.set(mo, (monthMap.get(mo) || 0) + val);

      const yr = d.slice(0, 4);
      yearMap.set(yr, (yearMap.get(yr) || 0) + val);
    }

    const byDay = Array.from(dayMap.entries())
      .map(([d, count]) => ({ date: d, count }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const byWeek = Array.from(weekMap.values()).sort((a, b) =>
      b.start_date.localeCompare(a.start_date)
    );

    const byMonth = Array.from(monthMap.entries())
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => b.month.localeCompare(a.month));

    const byYear = Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year.localeCompare(a.year));

    const activeDays = byDay.filter((entry) => entry.count > 0).length;
    const dailyAverage = activeDays > 0 ? Number((allTime / activeDays).toFixed(2)) : 0;

    let bestDay = null;
    for (const entry of byDay) {
      if (!bestDay || entry.count > bestDay.count) {
        bestDay = { date: entry.date, count: entry.count };
      }
    }

    // Current streak: consecutive days ending on referenceDate (or referenceDate - 1 if referenceDate has 0)
    let currentStreak = 0;
    let cursor = (dayMap.get(referenceDate) || 0) > 0 ? referenceDate : addDays(referenceDate, -1);
    while ((dayMap.get(cursor) || 0) > 0) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }

    const recentEvents = allEvents.slice(0, 200).map((ev) => ({
      event_id: ev.event_id,
      date: ev.date,
      delta: ev.delta,
      note: ev.note,
      timestamp: ev.timestamp,
    }));

    res.json({
      counter,
      reference_date: referenceDate,
      summary: {
        all_time: allTime,
        selected_date: selectedDateCount,
        this_week: thisWeek,
        this_month: thisMonth,
        this_year: thisYear,
        active_days: activeDays,
        daily_average: dailyAverage,
        best_day: bestDay,
        current_streak: currentStreak,
      },
      by_day: byDay,
      by_week: byWeek,
      by_month: byMonth,
      by_year: byYear,
      events: recentEvents,
    });
  } catch (error) {
    console.error('Error fetching counter analytics:', error);
    res.status(500).json({ error: 'Failed to fetch counter analytics.' });
  }
}

/**
 * GET /api/counters/summary?date=YYYY-MM-DD
 * Global summary across all active counters.
 */
export async function getCountersSummary(req, res) {
  try {
    const { date } = req.query || {};

    if (date !== undefined && date !== '' && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    }

    const referenceDate = date || getTodayDateString();
    const refWeek = getWeekInfo(referenceDate);
    const refMonth = referenceDate.slice(0, 7);
    const refYear = referenceDate.slice(0, 4);

    const counters = await Counter.find({ deleted: false }).sort({ created_at: 1 });
    const counterIds = counters.map((c) => c.counter_id);

    const events =
      counterIds.length > 0
        ? await CounterEvent.find({ counter_id: { $in: counterIds } })
        : [];

    const perCounterMap = new Map();
    for (const c of counters) {
      perCounterMap.set(c.counter_id, {
        counter_id: c.counter_id,
        name: c.name,
        description: c.description,
        color: c.color,
        icon: c.icon,
        selected_date_count: 0,
        week_count: 0,
        month_count: 0,
        year_count: 0,
        all_time_count: 0,
      });
    }

    let allTimeTotal = 0;
    let selectedDateTotal = 0;
    let thisWeekTotal = 0;
    let thisMonthTotal = 0;
    let thisYearTotal = 0;
    const dailyTotalsMap = new Map();

    for (const ev of events) {
      const entry = perCounterMap.get(ev.counter_id);
      if (!entry) continue;

      const d = ev.date;
      const val = ev.delta;

      entry.all_time_count += val;
      allTimeTotal += val;

      if (d === referenceDate) {
        entry.selected_date_count += val;
        selectedDateTotal += val;
      }
      if (d >= refWeek.start_date && d <= refWeek.end_date) {
        entry.week_count += val;
        thisWeekTotal += val;
      }
      if (d.slice(0, 7) === refMonth) {
        entry.month_count += val;
        thisMonthTotal += val;
      }
      if (d.slice(0, 4) === refYear) {
        entry.year_count += val;
        thisYearTotal += val;
      }

      dailyTotalsMap.set(d, (dailyTotalsMap.get(d) || 0) + val);
    }

    const dailyTotals = Array.from(dailyTotalsMap.entries())
      .map(([d, count]) => ({ date: d, count }))
      .sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      total_counters: counters.length,
      all_time_total: allTimeTotal,
      selected_date_total: selectedDateTotal,
      this_week_total: thisWeekTotal,
      this_month_total: thisMonthTotal,
      this_year_total: thisYearTotal,
      per_counter: Array.from(perCounterMap.values()),
      daily_totals: dailyTotals,
    });
  } catch (error) {
    console.error('Error fetching counters summary:', error);
    res.status(500).json({ error: 'Failed to fetch counters summary.' });
  }
}
