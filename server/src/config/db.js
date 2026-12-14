import pg from 'pg';
import 'dotenv/config';

const connectionString =
  process.env.NODE_ENV === 'test'
    ? process.env.DATABASE_URL_TEST || process.env.DATABASE_URL
    : process.env.DATABASE_URL;

// Return DATE columns as 'YYYY-MM-DD' strings to avoid timezone day-shifts.
pg.types.setTypeParser(1082, (value) => value);

export const pool = new pg.Pool({
  connectionString: connectionString || 'postgres://postgres:postgres@localhost:5432/sweety_db',
  max: 10,
});

export async function query(text, params) {
  return pool.query(text, params);
}

export async function closePool() {
  await pool.end();
}
