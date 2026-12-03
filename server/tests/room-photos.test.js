import { test, expect } from '@jest/globals';
import { session } from './helpers.js';
import request from './request.js';
import app from '../src/app.js';
import Hotel from '../src/models/Hotel.js';
import RoomType from '../src/models/RoomType.js';

process.env.HMS_TRANSACTION_TESTS = '1';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const typeData = { name: 'Double', capacity: 2, rate: 1250000, currency: 'PKR', isActive: true };
const hotelData = { name: 'Photo Hotel', code: 'PHT', address: 'Main Road', city: 'Karachi', country: 'Pakistan', email: 'hotel@example.com' };

async function setup() {
  const { agent } = await session('admin');
  const hotel = await Hotel.create(hotelData);
  const type = await RoomType.create({ ...typeData, hotel: hotel._id });
  const uploaded = await agent.post('/api/media').attach('file', png, { filename: 'room.png', contentType: 'image/png' });
  expect(uploaded.status).toBe(201);
  return { agent, hotel, type, mediaId: uploaded.body.media._id };
}

test('room types keep an ordered photo gallery and only accept gallery paths or uploaded images', async () => {
  const { agent, type, mediaId } = await setup();
  const images = [`media:${mediaId}`, '/images/room-suite.jpg'];
  const saved = await agent.put(`/api/hms/room-types/${type.id}`).send({ ...typeData, images });
  expect(saved.status).toBe(200);
  expect(saved.body.roomType.images).toEqual(images);

  // Saving without `images` (older clients) leaves the gallery unchanged.
  expect((await agent.put(`/api/hms/room-types/${type.id}`).send({ ...typeData, rate: 1300000 })).body.roomType.images).toEqual(images);

  for (const bad of [['https://evil.example/x.jpg'], ['/images/../secret.jpg'], ['media:000000000000000000000000'], ['/images/a.jpg', '/images/a.jpg'], Array.from({ length: 9 }, (_, i) => `/images/p${i}.jpg`)]) {
    expect((await agent.put(`/api/hms/room-types/${type.id}`).send({ ...typeData, images: bad })).status).toBe(400);
  }
});

test('uploaded room photos are public only while an active room type uses them', async () => {
  const { agent, hotel, type, mediaId } = await setup();
  const anonymous = request.agent(app);
  const photo = `/api/public/room-photos/${mediaId}`;
  expect((await anonymous.get(photo)).status).toBe(404);

  await agent.put(`/api/hms/room-types/${type.id}`).send({ ...typeData, images: [`media:${mediaId}`] });
  const served = await anonymous.get(photo);
  expect(served.status).toBe(200);
  expect(served.headers['content-type']).toContain('image/png');
  expect((await anonymous.get(`/api/public/room-types?hotel=${hotel.id}`)).body.roomTypes[0].images).toEqual([`media:${mediaId}`]);

  await RoomType.updateOne({ _id: type._id }, { isActive: false });
  expect((await anonymous.get(photo)).status).toBe(404);
  await RoomType.updateOne({ _id: type._id }, { isActive: true });
  await Hotel.updateOne({ _id: hotel._id }, { isActive: false });
  expect((await anonymous.get(photo)).status).toBe(404);
  expect((await anonymous.get('/api/public/room-photos/not-an-id')).status).toBe(400);
});
