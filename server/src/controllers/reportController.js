import { query } from '../config/db.js';
import { isValidDateString, monthStartStr, previousMonthRange, round1, todayStr } from '../utils/dateUtils.js';

function getDate(req, res) {
  const date = req.query.date || todayStr();
  if (!isValidDateString(date)) {
    res.status(400).json({ message: 'Please provide a valid date (YYYY-MM-DD).' });
    return null;
  }
  return date;
}

async function aggregate(userId, start, end) {
  const result = await query(
    `SELECT COUNT(*)::int AS total_count,
            MAX(glucose_value) AS highest,
            MIN(glucose_value) AS lowest,
            ROUND(AVG(glucose_value)::numeric, 1) AS average
     FROM glucose_readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, start, end]
  );
  const r = result.rows[0];
  return {
    totalReadings: r.total_count,
    highest: r.highest,
    lowest: r.lowest,
    average: r.total_count ? round1(r.average) : null,
  };
}

function normalize(row) {
  return {
    id: row.id,
    readingDate: typeof row.reading_date === 'string' ? row.reading_date.slice(0, 10) : new Date(row.reading_date).toISOString().slice(0, 10),
    timeSlot: row.time_slot,
    glucoseValue: row.glucose_value,
  };
}

export async function dailyReport(req, res, next) {
  try {
    const date = getDate(req, res); if (!date) return;
    const [stats, rows] = await Promise.all([
      aggregate(req.user.id, date, date),
      query('SELECT * FROM glucose_readings WHERE user_id=$1 AND reading_date=$2 ORDER BY created_at ASC, id ASC', [req.user.id, date]),
    ]);
    res.json({ date, startDate: date, endDate: date, ...stats, readings: rows.rows.map(normalize) });
  } catch (err) { next(err); }
}

export async function monthToDateReport(req, res, next) {
  try {
    const date = getDate(req, res); if (!date) return;
    const start = monthStartStr(date);
    const stats = await aggregate(req.user.id, start, date);
    res.json({ date, startDate: start, endDate: date, ...stats });
  } catch (err) { next(err); }
}

export async function monthlyReport(req, res, next) {
  try {
    const date = getDate(req, res); if (!date) return;
    const { start, end } = previousMonthRange(date);
    const stats = await aggregate(req.user.id, start, end);
    res.json({ date, startDate: start, endDate: end, ...stats });
  } catch (err) { next(err); }
}
