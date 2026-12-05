import { test, expect } from '@jest/globals';
import request from './request.js';
import app from '../src/app.js';
import { session } from './helpers.js';
import User from '../src/models/User.js';
import Reservation from '../src/models/Reservation.js';
import GuestProfile from '../src/models/GuestProfile.js';
import AuditEvent from '../src/models/AuditEvent.js';
process.env.HMS_TRANSACTION_TESTS = '1';
const date = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

async function bookedGuest() {
  const admin = await session('admin');
  const hotel = (await admin.agent.post('/api/hotels').send({ name: 'Privacy Hotel', code: 'PRIV', address: 'Road', city: 'Lahore', country: 'Pakistan', email: 'p@example.com' })).body.hotel;
  const type = (await admin.agent.post('/api/hms/room-types').send({ hotel: hotel._id, name: 'Single', capacity: 1, rate: 500000, currency: 'PKR' })).body.roomType;
  const room = (await admin.agent.post('/api/hms/rooms').send({ hotel: hotel._id, roomType: type._id, number: '201' })).body.room;
  const guest = request.agent(app);
  await guest.post('/api/auth/register').send({ name: 'Private Person', email: 'private@example.com', password: 'Password123!' });
  const profile = (await guest.post('/api/hms/guests').send({ hotel: hotel._id, name: 'Private Person', email: 'private@example.com', phone: '03001112222' })).body.guest;
  const booking = (await guest.post('/api/hms/reservations').send({ hotel: hotel._id, room: room._id, guest: profile._id, checkIn: date(5), checkOut: date(7), occupants: 1 })).body.reservation;
  return { admin, guest, booking };
}

test('guests can download all of their data', async () => {
  const { guest, booking } = await bookedGuest();
  const res = await guest.get('/api/account/export');
  expect(res.status).toBe(200);
  expect(res.headers['content-disposition']).toMatch(/attachment; filename="luxurystay-my-data-/);
  expect(res.body.account).toMatchObject({ name: 'Private Person', email: 'private@example.com', role: 'user' });
  expect(res.body.reservations.map((r) => r._id)).toEqual([booking._id]);
  expect(res.body.guestProfiles).toHaveLength(1);
  expect(res.body.activity.map((e) => e.action)).toContain('reservation.create');
  expect(JSON.stringify(res.body)).not.toMatch(/password|resetHash|refreshToken/i);
});

test('account deletion needs the password, waits for upcoming bookings, then removes personal details', async () => {
  const { admin, guest, booking } = await bookedGuest();
  expect((await guest.delete('/api/account').send({ currentPassword: 'wrong-password' })).status).toBe(400);
  const blocked = await guest.delete('/api/account').send({ currentPassword: 'Password123!' });
  expect(blocked.status).toBe(409);
  expect((await guest.post(`/api/hms/reservations/${booking._id}/cancel`).send({ version: 0, reason: 'Plans changed' })).status).toBe(200);

  const deleted = await guest.delete('/api/account').send({ currentPassword: 'Password123!' });
  expect(deleted.status).toBe(200);
  expect(await User.exists({ email: 'private@example.com' })).toBeNull();
  expect((await guest.get('/api/auth/me')).status).toBe(401);
  expect((await request.agent(app).post('/api/auth/login').send({ email: 'private@example.com', password: 'Password123!' })).status).toBe(401);

  const kept = await Reservation.findById(booking._id).lean();
  expect(kept.status).toBe('cancelled');
  expect(kept.contact.name).toBe('Deleted guest');
  expect(kept.contact.email).not.toContain('private@example.com');
  expect(await GuestProfile.exists({ email: 'private@example.com' })).toBeNull();
  const events = await AuditEvent.find({ 'actorSnapshot.name': 'Private Person' });
  expect(events).toHaveLength(0);
  const log = await admin.agent.get('/api/audit').query({ action: 'account.deleted' });
  expect(log.body.events).toHaveLength(1);
});

test('staff cannot delete their own account', async () => {
  const manager = await session('manager');
  const res = await manager.agent.delete('/api/account').send({ currentPassword: 'Password123!' });
  expect(res.status).toBe(403);
});
