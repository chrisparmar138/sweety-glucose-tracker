import 'dotenv/config';
import bcrypt from 'bcrypt';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/sweety_db' });

function iso(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const hash = await bcrypt.hash('Demo@1234', 12);
  const userRes = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3)
     ON CONFLICT DO NOTHING RETURNING id`,
    ['Demo User', 'demo@sweety.com', hash]
  );
  let userId;
  if (userRes.rows.length) userId = userRes.rows[0].id;
  else {
    const existing = await pool.query('SELECT id FROM users WHERE LOWER(email)=$1', ['demo@sweety.com']);
    userId = existing.rows[0].id;
  }
  const samples = [
    [0, 'Morning (fasting)', 92], [0, 'After breakfast', 138], [0, 'After lunch', 152],
    [1, 'Morning (fasting)', 98], [1, 'After lunch', 141], [1, 'After dinner', 128],
    [2, 'Morning (fasting)', 105], [2, 'After dinner', 165],
    [5, 'Morning (fasting)', 88], [5, 'After breakfast', 130], [5, 'After dinner', 120],
    [12, 'Morning (fasting)', 95], [12, 'After lunch', 150],
    [20, 'Morning (fasting)', 91], [20, 'After dinner', 135],
    [32, 'Morning (fasting)', 99], [32, 'After lunch', 145], [32, 'After dinner', 140],
    [45, 'Morning (fasting)', 102], [45, 'After breakfast', 142],
  ];
  for (const [daysAgo, slot, value] of samples) {
    await pool.query(
      'INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING',
      [userId, iso(daysAgo), slot, value]
    );
  }
  console.log('Seed complete. Demo login: demo@sweety.com / Demo@1234');
  await pool.end();
}
main().catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
