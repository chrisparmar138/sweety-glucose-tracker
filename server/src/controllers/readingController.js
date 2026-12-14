import { query } from '../config/db.js';
import { validateReadingInput, hasErrors } from '../validators/readingValidator.js';

function normalize(row) {
  if (!row) return row;
  return {
    id: row.id,
    userId: row.user_id,
    readingDate: typeof row.reading_date === 'string' ? row.reading_date.slice(0, 10) : new Date(row.reading_date).toISOString().slice(0, 10),
    timeSlot: row.time_slot,
    glucoseValue: row.glucose_value,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function checkDuplicates(userId, date, slot, excludeId = null) {
  const dup = await query(
    'SELECT id FROM glucose_readings WHERE user_id=$1 AND reading_date=$2 AND time_slot=$3 AND ($4::int IS NULL OR id <> $4)',
    [userId, date, slot, excludeId]
  );
  if (dup.rows.length) return `You already have an ${slot} reading for this date.`;
  const count = await query('SELECT COUNT(*)::int AS c FROM glucose_readings WHERE user_id=$1 AND reading_date=$2 AND ($3::int IS NULL OR id <> $3)', [userId, date, excludeId]);
  // Only enforce max-4 when moving/adding would exceed; a same-day edit keeps count.
  if (!excludeId && count.rows[0].c >= 4) return 'You can add only 4 readings per day.';
  if (excludeId) {
    // Editing into a different date: that date must also have room.
    const targetCount = count.rows[0].c;
    if (targetCount >= 4) return 'You can add only 4 readings per day.';
  }
  return null;
}

export async function createReading(req, res, next) {
  try {
    const errors = validateReadingInput(req.body);
    if (hasErrors(errors)) return res.status(400).json({ message: 'Validation failed.', errors });
    const date = req.body.readingDate || req.body.date;
    const { timeSlot } = req.body;
    const glucoseValue = Number(req.body.glucoseValue);
    const dupMsg = await checkDuplicates(req.user.id, date, timeSlot);
    if (dupMsg) return res.status(409).json({ message: dupMsg, errors: { timeSlot: dupMsg } });
    const result = await query(
      'INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.user.id, date, timeSlot, glucoseValue]
    );
    res.status(201).json({ message: 'Reading added successfully.', reading: normalize(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'You already have a reading for this time slot on this date.' });
    if (err.code === '23514') return res.status(400).json({ message: 'Value must be between 40 and 600 mg/dL.' });
    next(err);
  }
}

export async function listReadings(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const order = req.query.sort === 'asc' ? 'ASC' : 'DESC';
    const params = [req.user.id];
    let where = 'WHERE user_id = $1';
    if (req.query.date) { params.push(req.query.date); where += ` AND reading_date = $${params.length}`; }
    const countRes = await query(`SELECT COUNT(*)::int AS total FROM glucose_readings ${where}`, params);
    const total = countRes.rows[0].total;
    params.push(limit, offset);
    const result = await query(
      `SELECT * FROM glucose_readings ${where} ORDER BY reading_date ${order}, created_at ${order}, id ${order} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({
      readings: result.rows.map(normalize),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) { next(err); }
}

export async function getReading(req, res, next) {
  try {
    const result = await query('SELECT * FROM glucose_readings WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ message: 'Reading not found.' });
    res.json({ reading: normalize(result.rows[0]) });
  } catch (err) { next(err); }
}

export async function updateReading(req, res, next) {
  try {
    const existing = await query('SELECT * FROM glucose_readings WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!existing.rows.length) return res.status(404).json({ message: 'Reading not found.' });
    const errors = validateReadingInput(req.body);
    if (hasErrors(errors)) return res.status(400).json({ message: 'Validation failed.', errors });
    const date = req.body.readingDate || req.body.date;
    const { timeSlot } = req.body;
    const glucoseValue = Number(req.body.glucoseValue);
    const dupMsg = await checkDuplicates(req.user.id, date, timeSlot, Number(req.params.id));
    if (dupMsg) return res.status(409).json({ message: dupMsg, errors: { timeSlot: dupMsg } });
    const result = await query(
      'UPDATE glucose_readings SET reading_date=$2, time_slot=$3, glucose_value=$4, updated_at=NOW() WHERE id=$1 AND user_id=$5 RETURNING *',
      [req.params.id, date, timeSlot, glucoseValue, req.user.id]
    );
    res.json({ message: 'Reading updated successfully.', reading: normalize(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'You already have a reading for this time slot on this date.' });
    next(err);
  }
}

export async function deleteReading(req, res, next) {
  try {
    const result = await query('DELETE FROM glucose_readings WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ message: 'Reading not found.' });
    res.json({ message: 'Reading deleted successfully.' });
  } catch (err) { next(err); }
}
