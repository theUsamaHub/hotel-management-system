import { test, expect } from '@jest/globals';
import request from './request.js';
import app from '../src/app.js';
import { session } from './helpers.js';
import User from '../src/models/User.js';

test('activity log records the full account lifecycle, including failed and blocked sign-ins', async () => {
  const admin = await session('admin');
  const guest = request.agent(app);
  expect((await guest.post('/api/auth/register').send({ name: 'Log Guest', email: 'log@example.com', password: 'Password123!' })).status).toBe(201);
  expect((await guest.post('/api/auth/logout').send({})).status).toBe(200);
  expect((await guest.post('/api/auth/login').send({ email: 'log@example.com', password: 'WrongPass1!' })).status).toBe(401);
  expect((await guest.post('/api/auth/login').send({ email: 'nobody@example.com', password: 'WrongPass1!' })).status).toBe(401);
  expect((await guest.post('/api/auth/login').send({ email: 'log@example.com', password: 'Password123!' })).status).toBe(200);
  expect((await guest.post('/api/auth/forgot-password').send({ email: 'log@example.com' })).status).toBe(200);
  await User.updateOne({ email: 'log@example.com' }, { isActive: false });
  expect((await guest.post('/api/auth/login').send({ email: 'log@example.com', password: 'Password123!' })).status).toBe(401);

  const { body } = await admin.agent.get('/api/audit').query({ search: 'Log Guest', limit: 50 });
  const actions = body.events.map((event) => event.action).reverse();
  expect(actions).toEqual(['auth.register', 'auth.logout', 'auth.login_failed', 'auth.login', 'account.password_reset_requested', 'auth.login_blocked']);
  expect(body.events.every((event) => event.actorSnapshot.role === 'user')).toBe(true);
});
