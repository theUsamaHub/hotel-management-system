import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';
import { activityLabel } from '../pages/admin/activityLabels.js';

test.each(['admin', 'manager', 'receptionist', 'user'])(
  '%s navigation has no Categories, Media library or Team members pages',
  (role) => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { name: 'Person', email: 'p@example.com', role } }}>
          <Sidebar />
        </AuthContext.Provider>
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Workspace navigation' });
    for (const removed of ['Categories', 'Media library', 'Team members']) {
      expect(nav).not.toHaveTextContent(removed);
    }
    if (role === 'admin') expect(nav).toHaveTextContent('Activity log');
  },
);

test('activity actions read as plain language, including unknown future actions', () => {
  expect(activityLabel('auth.login')).toBe('Signed in');
  expect(activityLabel('auth.login_failed')).toBe('Failed sign-in (wrong password)');
  expect(activityLabel('room_type.archive')).toBe('Room type archive');
});
