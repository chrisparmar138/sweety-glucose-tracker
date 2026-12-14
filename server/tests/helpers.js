import request from 'supertest';
import app from '../src/app.js';

export function makeAgent() { return request.agent(app); }
export const appRequest = request(app);

export async function registerUser(agent, overrides = {}) {
  const body = {
    name: 'Test User',
    email: `user${Date.now()}${Math.random().toString(36).slice(2, 7)}@example.com`,
    password: 'Pass1234',
    confirmPassword: 'Pass1234',
    ...overrides,
  };
  const res = await agent.post('/api/auth/register').send(body);
  return { res, body };
}
