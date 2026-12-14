import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { query, closePool } from '../src/config/db.js';

const here = resolve(fileURLToPath(import.meta.url), '../..');

export async function resetDb() {
  const schema = readFileSync(resolve(here, 'database/schema.sql'), 'utf8');
  await query(schema);
  await query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
}

export async function shutdown() { await closePool(); }
