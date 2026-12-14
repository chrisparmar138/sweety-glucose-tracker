import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { makeAgent, registerUser } from './helpers.js';
import { resetDb, shutdown } from './setup.js';

beforeEach(async () => { await resetDb(); });
afterAll(async () => { await shutdown(); });

describe('Authentication', () => {
  it('register succeeds and returns 201 without a password hash', async () => {
    const agent = makeAgent();
    const { res } = await registerUser(agent);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toContain('@example.com');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('$2b$');
  });

  it('rejects duplicate email case-insensitively', async () => {
    const agent = makeAgent();
    const { body } = await registerUser(agent, { email: 'Dup@Example.com' });
    const res2 = await agent.post('/api/auth/register').send({ ...body, name: 'Second' });
    expect(res2.status).toBe(409);
  });

  it('rejects invalid email and short password', async () => {
    const agent = makeAgent();
    const res = await agent.post('/api/auth/register').send({ name: 'X', email: 'not-an-email', password: '123', confirmPassword: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors.email).toBeTruthy();
    expect(res.body.errors.password).toBeTruthy();
  });

  it('login succeeds with correct credentials and /me returns the user', async () => {
    const agent = makeAgent();
    const { body } = await registerUser(agent);
    const login = await agent.post('/api/auth/login').send({ email: body.email, password: body.password });
    expect(login.status).toBe(200);
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(body.email);
  });

  it('login fails with wrong password or unknown email', async () => {
    const agent = makeAgent();
    const { body } = await registerUser(agent);
    const wrong = await agent.post('/api/auth/login').send({ email: body.email, password: 'WrongPass1' });
    expect(wrong.status).toBe(401);
    const ghost = await agent.post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Pass1234' });
    expect(ghost.status).toBe(401);
  });

  it('unauthorized access to readings is rejected', async () => {
    const agent = makeAgent();
    const res = await agent.get('/api/readings');
    expect(res.status).toBe(401);
  });

  it('logout clears the session', async () => {
    const agent = makeAgent();
    await registerUser(agent);
    await agent.post('/api/auth/logout');
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });
});
