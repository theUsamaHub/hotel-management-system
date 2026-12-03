import { beforeEach, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from './server.js';
import WebsiteChatbot, { RichText } from '../components/WebsiteChatbot.jsx';

function renderChat() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <WebsiteChatbot />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => sessionStorage.clear());

test('suggested question is sent and the formatted reply is shown', async () => {
  let sent;
  server.use(
    http.get('*/api/public/hotels', () => HttpResponse.json({ success: true, hotels: [{ _id: 'h1', name: 'Luxury Star Hotel' }] })),
    http.post('*/api/public/chat', async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ success: true, source: 'assistant', reply: 'We offer:\n* **Classic Double** — PKR 12,500\nSee the [Rooms page](/rooms).' });
    }),
  );
  renderChat();
  await userEvent.click(screen.getByRole('button', { name: 'Open hotel assistant' }));
  await userEvent.click(screen.getByRole('button', { name: /What rooms do you have/ }));
  expect(await screen.findByText('Classic Double')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Rooms page' })).toHaveAttribute('href', '/rooms');
  expect(sent.messages).toEqual([{ role: 'user', text: 'What rooms do you have and what do they cost?' }]);
});

test('Enter sends the typed question', async () => {
  server.use(
    http.get('*/api/public/hotels', () => HttpResponse.json({ success: true, hotels: [] })),
    http.post('*/api/public/chat', () => HttpResponse.json({ success: true, reply: 'Hello there' })),
  );
  renderChat();
  await userEvent.click(screen.getByRole('button', { name: 'Open hotel assistant' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Ask the hotel assistant' }), 'Hi{Enter}');
  expect(await screen.findByText('Hello there')).toBeVisible();
  expect(screen.getByText('Hi')).toBeVisible();
});

test('rich text never renders raw HTML and only links safe destinations', () => {
  render(
    <MemoryRouter>
      <RichText text={'<img src=x onerror=alert(1)> [bad](javascript:alert(1)) [ok](/contact)'} />
    </MemoryRouter>,
  );
  expect(document.querySelector('img')).toBeNull();
  expect(screen.queryByRole('link', { name: 'bad' })).toBeNull();
  expect(screen.getByRole('link', { name: 'ok' })).toHaveAttribute('href', '/contact');
});
