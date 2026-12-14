import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { makeAgent, registerUser } from './helpers.js';
import { resetDb, shutdown } from './setup.js';

beforeEach(async () => { await resetDb(); });
afterAll(async () => { await shutdown(); });

async function authedAgent() {
  const agent = makeAgent();
  await registerUser(agent);
  return agent;
}

const base = (over = {}) => ({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: 140, ...over });

describe('Glucose readings CRUD + validation', () => {
  it('adds a reading successfully (201)', async () => {
    const agent = await authedAgent();
    const res = await agent.post('/api/readings').send(base());
    expect(res.status).toBe(201);
    expect(res.body.reading.glucoseValue).toBe(140);
  });

  it('rejects missing glucose value', async () => {
    const agent = await authedAgent();
    const res = await agent.post('/api/readings').send({ readingDate: '2026-10-15', timeSlot: 'After lunch' });
    expect(res.status).toBe(400);
    expect(res.body.errors.glucoseValue).toBe('Please enter a glucose value.');
  });

  it('rejects values below 40 and above 600, accepts boundaries 40 and 600', async () => {
    const agent = await authedAgent();
    expect((await agent.post('/api/readings').send(base({ glucoseValue: 39 }))).status).toBe(400);
    expect((await agent.post('/api/readings').send(base({ glucoseValue: 601 }))).status).toBe(400);
    expect((await agent.post('/api/readings').send(base({ glucoseValue: 40 }))).status).toBe(201);
    expect((await agent.post('/api/readings').send(base({ readingDate: '2026-10-16', glucoseValue: 600 }))).status).toBe(201);
  });

  it('rejects decimal and negative values', async () => {
    const agent = await authedAgent();
    expect((await agent.post('/api/readings').send(base({ glucoseValue: 120.5 }))).status).toBe(400);
    expect((await agent.post('/api/readings').send(base({ glucoseValue: -5 }))).status).toBe(400);
  });

  it('rejects duplicate time slot on same date with 409', async () => {
    const agent = await authedAgent();
    await agent.post('/api/readings').send(base());
    const res = await agent.post('/api/readings').send(base({ glucoseValue: 150 }));
    expect(res.status).toBe(409);
    expect(res.body.message).toContain('After lunch');
  });

  it('enforces max 4 readings per day', async () => {
    const agent = await authedAgent();
    for (const slot of ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner']) {
      const r = await agent.post('/api/readings').send(base({ timeSlot: slot }));
      expect(r.status).toBe(201);
    }
    const fifth = await agent.post('/api/readings').send(base({ timeSlot: 'After lunch', glucoseValue: 111 }));
    expect(fifth.status).toBe(409);
  });

  it('rejects future dates and invalid dates/slots', async () => {
    const agent = await authedAgent();
    const future = await agent.post('/api/readings').send(base({ readingDate: '2999-01-01' }));
    expect(future.status).toBe(400);
    expect(future.body.errors.readingDate).toBe('Date cannot be in the future.');
    expect((await agent.post('/api/readings').send(base({ readingDate: '2026-02-30' }))).status).toBe(400);
    expect((await agent.post('/api/readings').send(base({ timeSlot: 'Snack' }))).status).toBe(400);
  });

  it('updates a reading, including editing itself without a false duplicate', async () => {
    const agent = await authedAgent();
    const created = await agent.post('/api/readings').send(base());
    const id = created.body.reading.id;
    const sameSlot = await agent.put(`/api/readings/${id}`).send(base({ glucoseValue: 175 }));
    expect(sameSlot.status).toBe(200);
    expect(sameSlot.body.reading.glucoseValue).toBe(175);
    // moving onto an occupied slot fails
    await agent.post('/api/readings').send(base({ timeSlot: 'After dinner' }));
    const clash = await agent.put(`/api/readings/${id}`).send(base({ timeSlot: 'After dinner' }));
    expect(clash.status).toBe(409);
  });

  it('deletes a reading', async () => {
    const agent = await authedAgent();
    const created = await agent.post('/api/readings').send(base());
    const del = await agent.delete(`/api/readings/${created.body.reading.id}`);
    expect(del.status).toBe(200);
    const list = await agent.get('/api/readings');
    expect(list.body.pagination.total).toBe(0);
  });

  it('prevents access to another user\u2019s data', async () => {
    const a = await authedAgent();
    const created = await a.post('/api/readings').send(base());
    const b = await authedAgent();
    expect((await b.get(`/api/readings/${created.body.reading.id}`)).status).toBe(404);
    expect((await b.put(`/api/readings/${created.body.reading.id}`).send(base({ glucoseValue: 200 }))).status).toBe(404);
    expect((await b.delete(`/api/readings/${created.body.reading.id}`)).status).toBe(404);
    const bList = await b.get('/api/readings');
    expect(bList.body.pagination.total).toBe(0);
    // same date+slot is allowed for a different user
    expect((await b.post('/api/readings').send(base())).status).toBe(201);
  });

  it('filters by date and paginates', async () => {
    const agent = await authedAgent();
    await agent.post('/api/readings').send(base());
    await agent.post('/api/readings').send(base({ readingDate: '2026-10-16', timeSlot: 'Morning (fasting)' }));
    const filtered = await agent.get('/api/readings?date=2026-10-15');
    expect(filtered.body.pagination.total).toBe(1);
    const page = await agent.get('/api/readings?page=1&limit=1');
    expect(page.body.readings).toHaveLength(1);
    expect(page.body.pagination.totalPages).toBe(2);
  });
});
