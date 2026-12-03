import { test, expect } from '@jest/globals';
import request from './request.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
process.env.HMS_TRANSACTION_TESTS = '1';

// Walks the full 52-step acceptance checklist, signing in as each real role.
const date = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const PASSWORD = 'Password123!';

test('Full hotel journey: every role, booking to feedback, with access checks', async () => {
  const failures = [];
  const actors = {};
  async function login(name, email) {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/login').send({ email, password: PASSWORD });
    if (res.status !== 200) throw new Error(`${name} login failed: ${res.body.message}`);
    actors[name] = { agent, user: res.body.user };
    return actors[name];
  }
  // Records a failed step and keeps going so one run reports every problem.
  async function call(step, who, method, path, data, expected = [200, 201]) {
    const agent = actors[who].agent;
    let req = agent[method](`/api${path}`);
    if (method === 'get' && data) req = req.query(data); else if (data) req = req.send(data);
    const res = await req;
    const ok = (Array.isArray(expected) ? expected : [expected]).includes(res.status);
    if (!ok) failures.push(`Step ${step} (${who} ${method.toUpperCase()} ${path}): got ${res.status} ${res.body.message || ''}`);
    return res.body;
  }
  function check(step, condition, message) { if (!condition) failures.push(`Step ${step}: ${message}`); }

  // 1–8 Admin sets up the hotel
  await User.create({ name: 'Admin', email: 'admin@example.com', password: PASSWORD, role: 'admin' });
  await login('admin', 'admin@example.com');
  const { hotel } = await call(2, 'admin', 'post', '/hotels', { name: 'Journey Hotel', code: 'JOURNEY', address: '1 Main Road', city: 'Lahore', country: 'Pakistan', email: 'journey@example.com' });
  const { hotel: otherHotel } = await call(2, 'admin', 'post', '/hotels', { name: 'Other Hotel', code: 'OTHER', address: '2 Side Road', city: 'Karachi', country: 'Pakistan', email: 'other@example.com' });
  const H = hotel._id;
  await call(3, 'admin', 'put', '/hms/policies', { hotel: H, version: 0, maxAdvanceDays: 365, maxStayNights: 30, cancellationDays: 0, taxBps: 1600, allowSameDay: true, checkInHour: 0, checkOutHour: 12, weekendRateBps: 10000 });
  const policy = await call(3, 'admin', 'get', '/hms/policies', { hotel: H });
  check(3, policy.source === 'hotel' && policy.policy?.taxBps === 1600, 'saved policy not returned');
  const { roomType } = await call(4, 'admin', 'post', '/hms/room-types', { hotel: H, name: 'Deluxe Double', capacity: 2, rate: 1000000, currency: 'PKR' });
  const { room } = await call(5, 'admin', 'post', '/hms/rooms', { hotel: H, roomType: roomType._id, number: '101', floor: '1' });
  const { room: room2 } = await call(5, 'admin', 'post', '/hms/rooms', { hotel: H, roomType: roomType._id, number: '102', floor: '1' });
  await call(5, 'admin', 'post', '/hms/rooms', { hotel: H, roomType: roomType._id, number: '101' }, 409);
  const staff = {};
  for (const role of ['manager', 'receptionist', 'housekeeping', 'maintenance']) {
    const body = await call(6, 'admin', 'post', '/staff', { name: `${role} person`, role, hotel: H, email: `${role}@example.com`, password: PASSWORD });
    staff[role] = body.user;
    await login(role, `${role}@example.com`);
  }
  const { service: breakfast } = await call(7, 'admin', 'post', '/hms/services', { hotel: H, name: 'Breakfast', unitPrice: 150000, currency: 'PKR' });
  const { service: laundry } = await call(7, 'admin', 'post', '/hms/services', { hotel: H, name: 'Laundry', unitPrice: 50000, currency: 'PKR' });
  await call(8, 'admin', 'get', '/admin/dashboard');
  const hotels = await call(8, 'admin', 'get', '/hotels');
  check(8, hotels.hotels?.length === 2, 'hotel list incomplete');
  const staffList = await call(8, 'admin', 'get', '/staff');
  check(8, staffList.staff?.length === 4, 'staff list incomplete');
  const auditList = await call(8, 'admin', 'get', '/audit');
  check(8, auditList.pagination?.total > 0, 'activity log empty');

  // 9–14 Guest registers and books
  const guestAgent = request.agent(app);
  const reg = await guestAgent.post('/api/auth/register').send({ name: 'Ayesha Guest', email: 'guest@example.com', password: PASSWORD });
  check(10, reg.status === 201, `register failed ${reg.status} ${reg.body.message}`);
  await login('guest', 'guest@example.com');
  const catalog = await call(11, 'guest', 'get', '/hms/hotels');
  check(11, catalog.hotels?.some((h) => h._id === H), 'guest cannot see hotel');
  const { guest: profile } = await call(11, 'guest', 'post', '/hms/guests', { hotel: H, name: 'Ayesha Guest', email: 'guest@example.com', phone: '03001234567' });
  const search = await call(12, 'guest', 'get', '/hms/availability', { hotel: H, checkIn: date(0), checkOut: date(2), occupants: 2 });
  check(12, search.rooms?.length === 2, `expected 2 available rooms, got ${search.rooms?.length}`);
  await call(12, 'guest', 'get', '/hms/availability', { hotel: H, checkIn: date(0), checkOut: date(2), occupants: 5 }).then((r) => check(12, r.rooms?.length === 0, 'capacity filter ignored'));
  const { reservation } = await call(13, 'guest', 'post', '/hms/reservations', { hotel: H, room: room._id, guest: profile._id, checkIn: date(0), checkOut: date(2), occupants: 2 });
  const mine = await call(14, 'guest', 'get', '/hms/reservations', { hotel: H });
  check(14, mine.reservations?.[0]?.status === 'pending', 'booking not pending');

  // 15–19 Receptionist confirms and checks in
  const pending = await call(16, 'receptionist', 'get', '/hms/reservations', { hotel: H, status: 'pending' });
  check(17, pending.reservations?.some((r) => r._id === reservation._id), 'receptionist cannot see pending booking');
  await call(17, 'receptionist', 'post', `/hms/reservations/${reservation._id}/confirm`, { version: 0 });
  const { stay } = await call(18, 'receptionist', 'post', `/hms/reservations/${reservation._id}/check-in`, { version: 1, guestVerified: true, verificationNote: 'CNIC checked', keys: ['101-A'] });
  const S = stay._id;
  let detail = await call(19, 'receptionist', 'get', `/hms/stays/${S}`);
  await call(19, 'receptionist', 'post', `/hms/stays/${S}/keys`, { version: detail.stay.version, label: '101-B' });
  const rooms = await call(19, 'receptionist', 'get', '/hms/rooms', { hotel: H });
  check(19, rooms.rooms?.find((r) => r._id === room._id)?.status === 'occupied', 'room not occupied after check-in');

  // 20–24 Guest during stay
  const active = await call(21, 'guest', 'get', '/hms/stays', { hotel: H, status: 'active' });
  check(21, active.stays?.length === 1, 'guest cannot see active stay');
  const services = await call(22, 'guest', 'get', '/hms/services', { hotel: H });
  check(22, services.services?.length === 2, 'guest cannot see services');
  const { request: breakfastReq } = await call(22, 'guest', 'post', '/hms/service-requests', { stay: S, service: breakfast._id, quantity: 2 });
  const { request: laundryReq } = await call(22, 'guest', 'post', '/hms/service-requests', { stay: S, service: laundry._id, quantity: 1 });
  const { request: issue } = await call(23, 'guest', 'post', '/hms/maintenance', { hotel: H, room: room._id, title: 'AC not cooling', description: 'Air conditioner blows warm air' });
  const notes = await call(24, 'guest', 'get', '/hms/notifications', { hotel: H });
  check(24, notes.pagination?.total > 0, 'guest has no notifications');
  const guestBill = await call(24, 'guest', 'get', `/hms/stays/${S}/bill`);
  check(24, guestBill.bill?.total === 2320000, `unexpected bill total ${guestBill.bill?.total}`);

  // 25–29 Manager oversight
  const reqs = await call(26, 'manager', 'get', '/hms/service-requests', { hotel: H });
  check(26, reqs.requests?.length === 2, 'manager cannot see service requests');
  const assignees = await call(26, 'manager', 'get', '/hms/service-assignees', { hotel: H });
  check(26, assignees.staff?.some((s) => s._id === staff.housekeeping._id), 'housekeeping not assignable');
  await call(26, 'manager', 'put', `/hms/service-requests/${breakfastReq._id}/assignment`, { version: 0, assignedTo: staff.housekeeping._id });
  const issues = await call(27, 'manager', 'get', '/hms/maintenance', { hotel: H });
  check(27, issues.requests?.some((r) => r._id === issue._id), 'manager cannot see guest issue');
  await call(27, 'manager', 'put', `/hms/maintenance/${issue._id}`, { version: 0, assignedTo: staff.maintenance._id, priority: 'high', blocksRoom: true });
  // Second room: blocked repair while vacant, to verify cleaning is still required afterwards.
  const { request: repair2 } = await call(27, 'manager', 'post', '/hms/maintenance', { hotel: H, room: room2._id, title: 'Broken window', description: 'Glass cracked', priority: 'urgent', blocksRoom: true, assignedTo: staff.maintenance._id });
  await call(28, 'manager', 'get', '/hms/policies', { hotel: H });
  await call(28, 'manager', 'get', '/hms/feedback', { hotel: H });
  await call(28, 'manager', 'get', '/hms/reports', { hotel: H, from: date(0), to: date(1) });
  let bill = (await call(29, 'manager', 'get', `/hms/stays/${S}/bill`)).bill;
  await call(29, 'manager', 'put', `/hms/stays/${S}/bill`, { version: bill.version, taxBps: 1600, discount: 100000, discountReason: '' }, 400);
  await call(29, 'manager', 'put', `/hms/stays/${S}/bill`, { version: bill.version, taxBps: 1600, discount: 100000, discountReason: 'AC fault goodwill' });

  // 30–33 Housekeeping & Maintenance
  await call(31, 'housekeeping', 'post', `/hms/service-requests/${breakfastReq._id}/action`, { version: 1, action: 'start', notes: 'Preparing tray' });
  await call(31, 'housekeeping', 'post', `/hms/service-requests/${breakfastReq._id}/action`, { version: 2, action: 'complete', notes: 'Delivered' });
  const myRepairs = await call(32, 'maintenance', 'get', '/hms/maintenance', { hotel: H });
  check(32, myRepairs.requests?.length === 2, `maintenance sees ${myRepairs.requests?.length} repairs`);
  await call(32, 'maintenance', 'post', `/hms/maintenance/${issue._id}/action`, { version: 1, action: 'start', notes: 'Checking compressor' });
  await call(32, 'maintenance', 'post', `/hms/maintenance/${issue._id}/action`, { version: 2, action: 'resolve', notes: 'Gas refilled' });
  await call(33, 'maintenance', 'post', `/hms/maintenance/${repair2._id}/action`, { version: 0, action: 'start', notes: 'Replacing glass' });
  await call(33, 'maintenance', 'post', `/hms/maintenance/${repair2._id}/action`, { version: 1, action: 'resolve', notes: 'Glass replaced' });
  const afterRepair = (await call(33, 'manager', 'get', '/hms/rooms', { hotel: H })).rooms?.find((r) => r._id === room2._id);
  check(33, afterRepair?.status === 'cleaning', `repaired room is ${afterRepair?.status}, expected cleaning`);
  const avail2 = await call(33, 'guest', 'get', '/hms/availability', { hotel: H, checkIn: date(0), checkOut: date(1), occupants: 1 });
  check(33, !avail2.rooms?.some((r) => r._id === room2._id), 'repaired room bookable before cleaning');

  // 34–40 Receptionist settles and checks out
  await call(35, 'receptionist', 'post', `/hms/service-requests/${laundryReq._id}/action`, { version: 0, action: 'cancel', notes: 'Guest no longer needs it' });
  bill = (await call(36, 'receptionist', 'get', `/hms/stays/${S}/bill`)).bill;
  // 2 nights 20,000 + breakfast 3,000 − 1,000 discount = 22,000; 16% tax = 3,520; total 25,520 PKR.
  check(36, bill.total === 2552000, `bill total ${bill.total}, expected 2552000`);
  await call(36, 'receptionist', 'post', `/hms/stays/${S}/payments`, { version: bill.version, amount: 500000, method: 'cash', reference: 'RCPT-1001' });
  bill = (await call(40, 'receptionist', 'get', `/hms/stays/${S}/bill`)).bill;
  await call(40, 'receptionist', 'post', `/hms/stays/${S}/payments`, { version: bill.version, amount: 100, method: 'cash', reference: 'RCPT-1001' }, 409);
  await call(40, 'receptionist', 'post', `/hms/stays/${S}/payments`, { version: bill.version, amount: bill.balance + 1, method: 'card', reference: 'RCPT-1002' }, 409);
  detail = await call(37, 'receptionist', 'get', `/hms/stays/${S}`);
  const [keyA, keyB] = detail.keys;
  await call(37, 'receptionist', 'post', `/hms/stays/${S}/check-out`, { version: detail.stay.version, billingReviewed: true, amount: bill.balance, currency: 'PKR', method: 'card', reference: 'RCPT-1003' }, 409);
  await call(37, 'receptionist', 'post', `/hms/stays/${S}/keys/${keyA._id}/close`, { version: detail.stay.version, status: 'returned', note: 'Returned at desk' });
  await call(37, 'receptionist', 'post', `/hms/stays/${S}/keys/${keyB._id}/close`, { version: detail.stay.version + 1, status: 'returned', note: 'Returned at desk' });
  bill = (await call(38, 'receptionist', 'get', `/hms/stays/${S}/bill`)).bill;
  check(38, bill.balance === 2052000, `balance ${bill.balance}`);
  await call(38, 'receptionist', 'post', `/hms/stays/${S}/check-out`, { version: bill.version, billingReviewed: true, amount: bill.balance, currency: 'PKR', method: 'card', reference: 'RCPT-1001' }, 409);
  await call(38, 'receptionist', 'post', `/hms/stays/${S}/check-out`, { version: bill.version, billingReviewed: true, amount: bill.balance, currency: 'PKR', method: 'card', reference: 'RCPT-1004' });
  bill = (await call(39, 'receptionist', 'get', `/hms/stays/${S}/bill`)).bill;
  check(39, bill.status === 'issued' && bill.balance === 0 && !!bill.number, `invoice ${bill.status} balance ${bill.balance}`);
  const roomAfter = (await call(39, 'receptionist', 'get', '/hms/rooms', { hotel: H })).rooms?.find((r) => r._id === room._id);
  check(39, roomAfter?.status === 'cleaning', `room after checkout is ${roomAfter?.status}`);

  // 41–44 Housekeeping prepares the room (no one assigned the checkout task)
  const tasks = await call(42, 'housekeeping', 'get', '/hms/housekeeping', { hotel: H });
  const checkoutTask = tasks.tasks?.find((t) => (t.room?._id || t.room) === room._id);
  check(42, !!checkoutTask, 'housekeeping cannot see the checkout cleaning task');
  if (checkoutTask) {
    await call(43, 'housekeeping', 'post', `/hms/housekeeping/${checkoutTask._id}/action`, { version: checkoutTask.version, action: 'start', notes: 'Cleaning started' });
    await call(43, 'housekeeping', 'post', `/hms/housekeeping/${checkoutTask._id}/action`, { version: checkoutTask.version + 1, action: 'complete', notes: 'Room inspected and ready' });
  }
  const repairTask = tasks.tasks?.find((t) => (t.room?._id || t.room) === room2._id);
  check(33, !!repairTask, 'housekeeping cannot see the post-repair cleaning task');
  if (repairTask) {
    await call(33, 'housekeeping', 'post', `/hms/housekeeping/${repairTask._id}/action`, { version: repairTask.version, action: 'start', notes: 'Clearing glass' });
    await call(33, 'housekeeping', 'post', `/hms/housekeeping/${repairTask._id}/action`, { version: repairTask.version + 1, action: 'complete', notes: 'Ready' });
  }
  const finalAvail = await call(44, 'guest', 'get', '/hms/availability', { hotel: H, checkIn: date(3), checkOut: date(5), occupants: 2 });
  check(44, finalAvail.rooms?.some((r) => r._id === room._id), 'cleaned room not available');

  // 45–48 Guest completes the stay
  const done = await call(46, 'guest', 'get', '/hms/stays', { hotel: H, status: 'completed' });
  check(46, done.stays?.length === 1, 'guest cannot see completed stay');
  const invoice = (await call(46, 'guest', 'get', `/hms/stays/${S}/bill`)).bill;
  check(46, invoice.status === 'issued', 'guest cannot see final invoice');
  await call(47, 'guest', 'post', '/hms/feedback', { stay: S, rating: 4, comment: 'Lovely stay, AC fixed fast' });
  await call(48, 'guest', 'get', `/hms/reservations/${reservation._id}/history`).then((r) => check(48, r.pagination?.total >= 3, 'reservation history thin'));
  await call(48, 'guest', 'get', `/hms/stays/${S}/history`);
  await call(48, 'guest', 'get', `/hms/stays/${S}/billing-history`);
  await call(48, 'guest', 'get', '/hms/notifications', { hotel: H });

  // 49–52 Records and access control
  const report = (await call(50, 'manager', 'get', '/hms/reports', { hotel: H, from: date(0), to: date(1) })).report;
  check(50, report?.payments?.[0]?.amount === 2552000, `payments report ${JSON.stringify(report?.payments)}`);
  check(50, report?.invoices?.[0]?.count === 1, 'invoice report missing');
  check(50, report?.feedback?.count === 1, 'feedback report missing');
  await call(50, 'admin', 'get', '/admin/dashboard', { hotel: H });
  const log = await call(51, 'admin', 'get', '/audit', { action: 'stay.check_out' });
  const ev = log.events?.[0];
  check(51, ev?.actorSnapshot?.role === 'receptionist' && ev?.target === S, `audit entry ${JSON.stringify(ev?.actorSnapshot)}`);
  await call(52, 'admin', 'get', `/hotels/${otherHotel._id}`, null, 200);
  for (const role of ['manager', 'receptionist', 'housekeeping', 'maintenance']) {
    await call(52, role, 'get', `/hotels/${otherHotel._id}`, null, [403, 404]);
    await call(52, role, 'get', '/hms/service-requests', { hotel: otherHotel._id }, [403, 404]);
  }
  await call(52, 'manager', 'get', '/hms/reservations', { hotel: otherHotel._id }, [403, 404]);
  await call(52, 'receptionist', 'get', '/hms/rooms', { hotel: otherHotel._id }, [403, 404]);
  const stranger = request.agent(app);
  await stranger.post('/api/auth/register').send({ name: 'Other Guest', email: 'other@example.com', password: PASSWORD });
  await login('stranger', 'other@example.com');
  await call(52, 'stranger', 'get', `/hms/stays/${S}/bill`, null, [403, 404]);
  await call(52, 'stranger', 'get', `/hms/reservations/${reservation._id}`, null, [403, 404]);

  expect(failures).toEqual([]);
}, 120000);
