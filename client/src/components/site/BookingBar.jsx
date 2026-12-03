import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { todayISO } from '../../utils/format.js';

const addDays = (iso, days) => {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};

/**
 * Shared stay-search state. `goToBooking` sends the guest into the real
 * booking flow (/user/operations → SearchRooms), which reads hotel, checkIn,
 * checkOut and occupants from the query string. Guests who are not signed in
 * are sent to login first and returned there afterwards.
 */
export function useStayPlanner(hotel) {
  const { user, isAuthed } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ checkIn: todayISO(1), checkOut: todayISO(2), occupants: 2 });
  const [error, setError] = useState('');

  function change(field, value) {
    setError('');
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'checkIn' && next.checkOut <= value) next.checkOut = addDays(value, 1);
      return next;
    });
  }

  function bookingSearch() {
    return `?${new URLSearchParams({
      tab: 'search',
      hotel: hotel?._id || '',
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      occupants: String(form.occupants),
    })}`;
  }

  function validate() {
    if (form.checkOut <= form.checkIn) {
      setError('Check-out must be after check-in.');
      return false;
    }
    return true;
  }

  function goToBooking(event) {
    event?.preventDefault();
    if (!validate()) return;
    const search = bookingSearch();
    if (!isAuthed) {
      navigate('/login', { state: { from: { pathname: '/user/operations', search } } });
      return;
    }
    navigate(`${user?.role === 'admin' ? '/admin' : '/user'}/operations${search}`);
  }

  const nights = Math.max(
    1,
    Math.round((Date.parse(`${form.checkOut}T00:00:00Z`) - Date.parse(`${form.checkIn}T00:00:00Z`)) / 86400000),
  );

  return { form, change, error, setError, validate, goToBooking, bookingSearch, nights, isAuthed, user };
}

export default function BookingBar({
  hotels = [],
  hotelId = '',
  onHotel,
  form,
  onChange,
  onSubmit,
  busy = false,
  label = 'Booking',
  solid = false,
}) {
  const showHotel = hotels.length > 1 && onHotel;
  const cols = showHotel ? 4 : 3;
  return (
    <form
      className={`vh-booking${solid ? ' vh-booking--solid' : ''}${showHotel ? ' vh-booking--hotel' : ''}`}
      style={{ '--vh-cols': cols }}
      onSubmit={onSubmit}
      aria-label="Search room availability"
    >
      {showHotel && (
        <label className="vh-field">
          <span>Hotel</span>
          <select value={hotelId} onChange={(event) => onHotel(event.target.value)} required>
            {hotels.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
                {item.city ? ` · ${item.city}` : ''}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="vh-field">
        <span>Check-in</span>
        <input type="date" min={todayISO()} value={form.checkIn} onChange={(event) => onChange('checkIn', event.target.value)} required />
      </label>
      <label className="vh-field">
        <span>Check-out</span>
        <input type="date" min={form.checkIn} value={form.checkOut} onChange={(event) => onChange('checkOut', event.target.value)} required />
      </label>
      <label className="vh-field">
        <span>Guests</span>
        <select value={form.occupants} onChange={(event) => onChange('occupants', Number(event.target.value))}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'guest' : 'guests'}
            </option>
          ))}
        </select>
      </label>
      <button className="vh-booking-submit" type="submit" disabled={busy}>
        {busy ? 'Searching…' : label} <ArrowRight aria-hidden="true" />
      </button>
    </form>
  );
}
