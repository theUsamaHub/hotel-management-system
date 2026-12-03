import { test, expect, jest } from '@jest/globals';
import request from './request.js';
import app from '../src/app.js';
import Hotel from '../src/models/Hotel.js';
import RoomType from '../src/models/RoomType.js';
import Service from '../src/models/Service.js';
import SiteContent from '../src/models/SiteContent.js';
import { env } from '../src/config/env.js';

test('public hotel assistant grounds its response in MongoDB data and keeps the Gemini key server-side', async () => {
  const hotel = await Hotel.create({ name: 'Test Hotel', code: 'TST', address: 'Main Road', city: 'Karachi', country: 'Pakistan', email: 'hotel@example.com', phone: '+92 300 0000000' });
  await RoomType.create({ hotel: hotel._id, name: 'Double Room', description: 'Room with a king bed', capacity: 2, rate: 1250000, currency: 'PKR' });
  await Service.create({ hotel: hotel._id, name: 'Breakfast', description: 'Breakfast tray per guest', unitPrice: 180000, currency: 'PKR' });
  await SiteContent.create({ kind: 'faq', slug: 'check-in', title: 'Check-in time', summary: 'Check-in starts at the published hotel time.', body: 'Ask the desk for your arrival details.', isPublished: true });
  const previousKey = env.GEMINI_API_KEY;
  env.GEMINI_API_KEY = 'test-gemini-key';
  const provider = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: 'A double room is listed at the current rate.' }] } }] }),
  });
  try {
    const response = await request.agent(app).post('/api/public/chat').send({
      hotel: String(hotel._id), messages: [{ role: 'user', text: 'How much is a double room?' }],
    });
    expect(response.status).toBe(200);
    expect(response.body.reply).toContain('current rate');
    const [url, options] = provider.mock.calls[0];
    expect(url).toContain(env.GEMINI_MODEL);
    expect(options.headers['x-goog-api-key']).toBe('test-gemini-key');
    expect(options.headers.Authorization).toBeUndefined();
    const payload = JSON.parse(options.body);
    const prompt = payload.systemInstruction.parts[0].text;
    expect(prompt).toContain('Double Room');
    expect(prompt).toContain('12500.00 PKR');
    expect(prompt).toContain('Breakfast');
    expect(prompt).toContain('Check-in time');
  } finally {
    env.GEMINI_API_KEY = previousKey;
    provider.mockRestore();
  }
});

test('public hotel assistant answers from hotel data when no key is configured', async () => {
  const hotel = await Hotel.create({ name: 'Test Hotel', code: 'TST', address: 'Main Road', city: 'Karachi', country: 'Pakistan', email: 'hotel@example.com' });
  await RoomType.create({ hotel: hotel._id, name: 'Double Room', capacity: 2, rate: 1250000, currency: 'PKR' });
  const previousKey = env.GEMINI_API_KEY;
  env.GEMINI_API_KEY = '';
  const provider = jest.spyOn(globalThis, 'fetch');
  try {
    const response = await request.agent(app).post('/api/public/chat').send({ hotel: String(hotel._id), messages: [{ role: 'user', text: 'What rooms do you have?' }] });
    expect(response.status).toBe(200);
    expect(response.body.source).toBe('offline');
    expect(response.body.reply).toContain('Double Room');
    expect(response.body.reply).toContain('PKR 12,500');
    expect(provider).not.toHaveBeenCalled();
  } finally {
    env.GEMINI_API_KEY = previousKey;
    provider.mockRestore();
  }
});

test('public hotel assistant falls back to the next model, then to hotel data, when models are overloaded', async () => {
  const hotel = await Hotel.create({ name: 'Test Hotel', code: 'TST', address: 'Main Road', city: 'Karachi', country: 'Pakistan', email: 'hotel@example.com' });
  const previous = { key: env.GEMINI_API_KEY, model: env.GEMINI_MODEL, fallbacks: env.GEMINI_FALLBACK_MODELS };
  Object.assign(env, { GEMINI_API_KEY: 'test-gemini-key', GEMINI_MODEL: 'busy-model', GEMINI_FALLBACK_MODELS: ['spare-model'] });
  const overloaded = { ok: false, status: 503, json: async () => ({}) };
  const provider = jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(overloaded)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Answer from the spare model.' }] } }] }) });
  try {
    const send = () => request.agent(app).post('/api/public/chat').send({ hotel: String(hotel._id), messages: [{ role: 'user', text: 'How do I contact you?' }] });
    const first = await send();
    expect(first.body).toMatchObject({ reply: 'Answer from the spare model.', source: 'assistant' });
    expect(provider.mock.calls.map(([url]) => url.includes('busy-model') ? 'busy' : 'spare')).toEqual(['busy', 'spare']);

    provider.mockReset();
    provider.mockResolvedValue(overloaded);
    const second = await send();
    expect(second.status).toBe(200);
    expect(second.body.source).toBe('offline');
    expect(second.body.reply).toContain('hotel@example.com');
  } finally {
    Object.assign(env, { GEMINI_API_KEY: previous.key, GEMINI_MODEL: previous.model, GEMINI_FALLBACK_MODELS: previous.fallbacks });
    provider.mockRestore();
  }
});
