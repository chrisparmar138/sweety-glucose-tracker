import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { makeAgent, registerUser } from './helpers.js';
import { resetDb, shutdown } from './setup.js';
import { previousMonthRange, monthStartStr } from '../src/utils/dateUtils.js';

beforeEach(async () => { await resetDb(); });
afterAll(async () => { await shutdown(); });

async function seededAgent() {
  const agent = makeAgent();
  await registerUser(agent);
  const rows = [
    ['2026-09-30', 'Morning (fasting)', 100],
    ['2026-10-01', 'Morning (fasting)', 90],
    ['2026-10-15', 'Morning (fasting)', 100],
    ['2026-10-15', 'After lunch', 150],
    ['2026-10-15', 'After dinner', 131],
    ['2026-10-16', 'Morning (fasting)', 200], // after the 15th: excluded from MTD to 15th
  ];
  for (const [readingDate, timeSlot, glucoseValue] of rows) {
    const r = await agent.post('/api/readings').send({ readingDate, timeSlot, glucoseValue });
    expect(r.status).toBe(201);
  }
  return agent;
}

describe('Reports', () => {
  it('daily report: max/min/avg(1dp)/count and only that date', async () => {
    const agent = await seededAgent();
    const res = await agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.highest).toBe(150);
    expect(res.body.lowest).toBe(100);
    expect(res.body.average).toBe(127); // (100+150+131)/3 = 127.0
    expect(res.body.totalReadings).toBe(3);
    expect(res.body.readings).toHaveLength(3);
  });

  it('month-to-date report runs from the 1st through the selected date inclusive', async () => {
    const agent = await seededAgent();
    const res = await agent.get('/api/reports/month-to-date?date=2026-10-15');
    expect(res.body.startDate).toBe('2026-10-01');
    expect(res.body.endDate).toBe('2026-10-15');
    expect(res.body.totalReadings).toBe(4); // 90,100,150,131 (excludes Sep 30 and Oct 16)
    expect(res.body.highest).toBe(150);
    expect(res.body.lowest).toBe(90);
  });

  it('monthly report covers the entire previous calendar month', async () => {
    const agent = await seededAgent();
    const res = await agent.get('/api/reports/monthly?date=2026-10-15');
    expect(res.body.startDate).toBe('2026-09-01');
    expect(res.body.endDate).toBe('2026-09-30');
    expect(res.body.totalReadings).toBe(1);
    expect(res.body.highest).toBe(100);
  });

  it('previous-month range handles January->December and leap years', () => {
    expect(previousMonthRange('2026-01-15')).toEqual({ start: '2025-12-01', end: '2025-12-31' });
    expect(previousMonthRange('2024-03-15')).toEqual({ start: '2024-02-01', end: '2024-02-29' }); // leap
    expect(previousMonthRange('2025-03-15')).toEqual({ start: '2025-02-01', end: '2025-02-28' });
    expect(monthStartStr('2026-10-15')).toBe('2026-10-01');
  });

  it('empty report returns null stats (no misleading zeros)', async () => {
    const agent = await seededAgent();
    const res = await agent.get('/api/reports/daily?date=2026-01-01');
    expect(res.body.totalReadings).toBe(0);
    expect(res.body.average).toBeNull();
    expect(res.body.highest).toBeNull();
    expect(res.body.readings).toEqual([]);
  });

  it('reports reject invalid dates and are user-scoped', async () => {
    const agent = await seededAgent();
    expect((await agent.get('/api/reports/daily?date=15-10-2026')).status).toBe(400);
    const other = makeAgent();
    await registerUser(other);
    const res = await other.get('/api/reports/month-to-date?date=2026-10-15');
    expect(res.body.totalReadings).toBe(0);
  });
});
