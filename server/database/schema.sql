-- Sweety database schema (idempotent)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Case-insensitive email uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS glucose_readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  glucose_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT glucose_value_range CHECK (glucose_value BETWEEN 40 AND 600),
  CONSTRAINT time_slot_allowed CHECK (time_slot IN ('Morning (fasting)','After breakfast','After lunch','After dinner')),
  CONSTRAINT unique_slot_per_day UNIQUE (user_id, reading_date, time_slot)
);
CREATE INDEX IF NOT EXISTS idx_readings_user_date ON glucose_readings (user_id, reading_date DESC);
CREATE INDEX IF NOT EXISTS idx_readings_user_date_slot ON glucose_readings (user_id, reading_date, time_slot);
