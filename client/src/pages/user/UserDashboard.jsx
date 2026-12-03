import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Bell,
  CalendarCheck,
  ClipboardList,
  ConciergeBell,
  KeyRound,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { all, get, money } from '../hms/shared.jsx';

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (iso) =>
  iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const daysUntil = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today()}T00:00:00Z`)) / 86400000);
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const tone = (status) =>
  ({
    confirmed: 'good',
    checked_in: 'live',
    active: 'live',
    completed: 'good',
    checked_out: 'good',
    resolved: 'good',
    pending: 'wait',
    open: 'wait',
    in_progress: 'live',
    cancelled: 'off',
  })[status] || 'wait';
const label = (status) => String(status || '').replaceAll('_', ' ');
const moduleIcon = { reservations: CalendarCheck, housekeeping: Sparkles, maintenance: Wrench, billing: ReceiptText };

/** First hotel the signed-in account can see (guests and staff alike). */
function useWorkspaceHotel() {
  const [selected, setSelected] = useState('');
  const query = useQuery({ queryKey: ['hms', 'dash-hotels'], queryFn: () => get('hotels', { page: 1, limit: 100 }) });
  const hotels = query.data?.hotels || [];
  const hotel = hotels.find((item) => item._id === selected) || hotels[0];
  return { hotel, hotels, setSelected, query };
}

function HotelSwitch({ hotels, hotel, onChange }) {
  if (hotels.length < 2) return null;
  return (
    <label className="ws-pill" style={{ textTransform: 'none', letterSpacing: 0 }}>
      Hotel
      <select value={hotel?._id || ''} onChange={(event) => onChange(event.target.value)} style={{ minHeight: 0, padding: '2px 6px', border: 0 }}>
        {hotels.map((item) => (
          <option key={item._id} value={item._id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Stat({ icon: Icon, label: name, value, hint, className = '' }) {
  return (
    <div className={`ws-stat ws-rise ${className}`}>
      <span className="ws-stat-label">
        {name}
        <Icon aria-hidden="true" />
      </span>
      <strong className={typeof value === 'string' && value.length > 9 ? 'is-money' : undefined}>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

function Notifications({ hotel }) {
  const query = useQuery({
    queryKey: ['hms', 'dash-notifications', hotel?._id],
    queryFn: () => get('notifications', { hotel: hotel._id, page: 1, limit: 6 }),
    enabled: Boolean(hotel?._id),
  });
  const items = query.data?.notifications || [];
  return (
    <section className="ws-panel ws-rise ws-rise-2">
      <div className="ws-panel-head">
        <h2>Updates</h2>
        <span className="ws-pill">
          <Bell size={12} aria-hidden="true" /> {items.filter((item) => !item.readAt).length} new
        </span>
      </div>
      {query.isPending ? (
        <div className="ws-empty">Loading updates…</div>
      ) : items.length ? (
        <div className="ws-feed">
          {items.map((item) => {
            const Icon = moduleIcon[item.module] || Bell;
            return (
              <div key={item._id} className={`ws-feed-item${item.readAt ? '' : ' is-unread'}`}>
                <Icon aria-hidden="true" />
                <div>
                  <p>{item.message}</p>
                  <small>
                    {label(item.module)} · {new Date(item.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </small>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ws-empty">You are all caught up — no new updates.</div>
      )}
    </section>
  );
}

/* ======================================================================== guest */
function GuestDashboard() {
  const { user } = useAuth();
  const { hotel, hotels, setSelected } = useWorkspaceHotel();
  const enabled = Boolean(hotel?._id);
  const reservations = useQuery({
    queryKey: ['hms', 'dash-reservations', hotel?._id],
    queryFn: () => all('reservations', 'reservations', { hotel: hotel._id }),
    enabled,
  });
  const stays = useQuery({ queryKey: ['hms', 'dash-stays', hotel?._id], queryFn: () => all('stays', 'stays', { hotel: hotel._id }), enabled });
  const requests = useQuery({
    queryKey: ['hms', 'dash-requests', hotel?._id],
    queryFn: () => all('service-requests', 'requests', { hotel: hotel._id }),
    enabled,
  });
  const active = (stays.data || []).find((stay) => stay.status === 'active');
  const bill = useQuery({ queryKey: ['hms', 'bill', active?._id], queryFn: () => get(`stays/${active._id}/bill`), enabled: Boolean(active?._id) });

  const bookings = reservations.data || [];
  const upcoming = bookings
    .filter((row) => ['pending', 'confirmed'].includes(row.status) && row.checkOut >= today())
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const completed = (stays.data || []).filter((stay) => stay.status === 'completed');
  const nights = bookings.filter((row) => row.status === 'checked_out').reduce((sum, row) => sum + (row.quote?.nights || 0), 0);
  const openRequests = (requests.data || []).filter((row) => ['pending', 'in_progress'].includes(row.status)).length;
  const tier = completed.length >= 6 ? 'Platinum' : completed.length >= 3 ? 'Gold' : completed.length >= 1 ? 'Silver' : 'Classic';
  const next = upcoming[0];
  const balance = bill.data?.bill;
  const first = user.name.split(' ')[0];

  return (
    <>
      <section className="ws-hero ws-rise">
        <div className="ws-hero-copy">
          <p className="eyebrow">{hotel?.name || 'Luxury Star Hotel'} · Guest lounge</p>
          <h1>
            {greeting()}, <em>{first}.</em>
          </h1>
          <p>
            {active
              ? `Welcome to your stay in room ${active.room?.number || ''}. Everything you need is one tap away.`
              : next
                ? `Your next stay begins ${daysUntil(next.checkIn) <= 0 ? 'today' : `in ${daysUntil(next.checkIn)} day${daysUntil(next.checkIn) === 1 ? '' : 's'}`}. We are getting everything ready.`
                : 'Your reservations, requests and invoices — all in one private lounge.'}
          </p>
          <div className="ws-hero-actions">
            <Link className="button" to="/user/operations?tab=search">
              Book a stay <ArrowUpRight size={16} />
            </Link>
            <Link className="button secondary" to={active ? '/user/services' : '/user/reservations'}>
              {active ? 'Request a service' : 'My reservations'}
            </Link>
            <HotelSwitch hotels={hotels} hotel={hotel} onChange={setSelected} />
          </div>
        </div>
        <div className="ws-member" aria-label={`${tier} member card for ${user.name}`}>
          <div className="ws-member-top">
            <strong>Luxury Star</strong>
            <span>Privilege</span>
          </div>
          <div>
            <div className="ws-chip" aria-hidden="true" />
          </div>
          <div className="ws-member-bottom">
            <span>
              Member
              <b>{user.name}</b>
            </span>
            <span style={{ textAlign: 'right' }}>
              Tier
              <em className="ws-tier">{tier}</em>
            </span>
          </div>
        </div>
      </section>

      <div className="ws-stats">
        <Stat icon={CalendarCheck} label="Upcoming" value={reservations.isPending ? '—' : upcoming.length} hint="Pending or confirmed bookings" className="ws-rise-1" />
        <Stat icon={BedDouble} label="Nights stayed" value={reservations.isPending ? '—' : nights} hint={`${completed.length} completed stay${completed.length === 1 ? '' : 's'}`} className="ws-rise-2" />
        <Stat icon={ConciergeBell} label="Open requests" value={requests.isPending ? '—' : openRequests} hint="Services in progress" className="ws-rise-3" />
        <Stat
          icon={Wallet}
          label="Balance due"
          value={balance ? money(balance.balance, balance.currency) : '—'}
          hint={balance ? 'On your current stay' : 'No active stay bill'}
          className="ws-rise-4"
        />
      </div>

      <div className="ws-grid">
        <section className="ws-panel ws-rise ws-rise-1">
          <div className="ws-panel-head">
            <h2>{active ? 'Your current stay' : 'Your next stay'}</h2>
            <Link className="ws-link" to={active ? '/user/stays' : '/user/reservations'}>
              View all <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          {active ? (
            <div className="ws-stay">
              <div className="ws-stay-img">
                <img src="/images/room-suite.jpg" alt="" />
              </div>
              <div className="ws-stay-body">
                <span className="ws-pill" data-tone="live">
                  Checked in
                </span>
                <h3>Room {active.room?.number || '—'}</h3>
                <div className="ws-dates">
                  <span>
                    Arrived<b>{fmt(active.checkedInAt)}</b>
                  </span>
                  <i>→</i>
                  <span>
                    Departure<b>{fmt(active.reservation?.checkOut)}</b>
                  </span>
                </div>
                <div className="ws-hero-actions">
                  <Link className="button" to="/user/services">
                    Request service
                  </Link>
                  <Link className="button secondary" to="/user/billing">
                    View bill
                  </Link>
                </div>
              </div>
            </div>
          ) : next ? (
            <div className="ws-stay">
              <div className="ws-stay-img">
                <img src="/images/deluxe-room.jpg" alt="" />
              </div>
              <div className="ws-stay-body">
                <span className="ws-pill" data-tone={tone(next.status)}>
                  {label(next.status)}
                </span>
                <h3>{next.quote?.roomType || 'Your room'}</h3>
                <div className="ws-dates">
                  <span>
                    Check-in<b>{fmt(next.checkIn)}</b>
                  </span>
                  <i>→</i>
                  <span>
                    Check-out<b>{fmt(next.checkOut)}</b>
                  </span>
                </div>
                <div className="ws-countdown">
                  <b>{Math.max(0, daysUntil(next.checkIn))}</b> days to go · {next.quote?.nights || 0} nights · {next.occupants} guest
                  {next.occupants === 1 ? '' : 's'}
                  {next.quote?.total != null && <> · {money(next.quote.total, next.quote.currency)}</>}
                </div>
              </div>
            </div>
          ) : (
            <div className="ws-empty">
              No upcoming stay yet.{' '}
              <Link className="ws-link" to="/user/operations?tab=search">
                Plan your next escape <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
        <Notifications hotel={hotel} />
      </div>

      <div className="ws-actions">
        {[
          ['/user/operations?tab=search', CalendarCheck, 'Book a stay', 'Search live availability and reserve your room.'],
          ['/user/reservations', ClipboardList, 'My reservations', 'Follow, change or cancel your bookings.'],
          ['/user/services', ConciergeBell, 'Guest services', 'Room service, laundry, wake-up calls, transport.'],
          ['/user/operations?tab=maintenance', Wrench, 'Report a problem', 'Something not right in your room? Tell us.'],
          ['/user/billing', ReceiptText, 'Bills & invoices', 'Live charges, payments and printable invoices.'],
          ['/user/feedback', Star, 'Share feedback', 'Rate your stay and help us improve.'],
        ].map(([to, Icon, title, text], index) => (
          <Link key={to} to={to} className={`ws-action ws-rise ws-rise-${(index % 4) + 1}`}>
            <Icon aria-hidden="true" />
            <ArrowUpRight className="ws-arrow" aria-hidden="true" />
            <h3>{title}</h3>
            <p>{text}</p>
          </Link>
        ))}
      </div>

      <section className="ws-panel ws-rise">
        <div className="ws-panel-head">
          <h2>Recent reservations</h2>
          <Link className="ws-link" to="/user/reservations">
            Manage <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {reservations.isPending ? (
          <div className="ws-empty">Loading reservations…</div>
        ) : bookings.length ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="ws-table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Dates</th>
                  <th className="ws-hide-sm">Reference</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 5).map((row) => (
                  <tr key={row._id}>
                    <td>{row.quote?.roomType || '—'} {row.quote?.roomNumber && <span className="muted">· {row.quote.roomNumber}</span>}</td>
                    <td>
                      {fmt(row.checkIn)} → {fmt(row.checkOut)}
                    </td>
                    <td className="ws-hide-sm ws-ref">{row.reference?.slice(0, 13)}</td>
                    <td>{row.quote?.total != null ? money(row.quote.total, row.quote.currency) : '—'}</td>
                    <td>
                      <span className="ws-pill" data-tone={tone(row.status)}>
                        {label(row.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ws-empty">You have not made a reservation yet.</div>
        )}
      </section>
    </>
  );
}

/* ======================================================================== staff */
const tasks = {
  manager: [
    ['reservations', 'Reservations', 'Review bookings, arrivals and changes.', ClipboardList],
    ['rooms', 'Room inventory', 'Keep rooms and availability up to date.', BedDouble],
    ['housekeeping', 'Housekeeping', 'Coordinate room cleaning and readiness.', Sparkles],
    ['maintenance', 'Maintenance', 'Review reported issues and repair progress.', Wrench],
    ['billing', 'Billing & invoices', 'Review guest charges, receipts and invoices.', ReceiptText],
    ['reports', 'Hotel reports', 'Occupancy, revenue and 7-day forecast.', ClipboardList],
  ],
  receptionist: [
    ['search', 'Find rooms', 'Check dates and make a reservation.', BedDouble],
    ['guests', 'Guest profiles', 'Maintain contact details for each guest.', Users],
    ['reservations', 'Reservations', 'Confirm and manage upcoming bookings.', ClipboardList],
    ['stays', 'Check-in & out', 'Manage arrivals, departures and room keys.', KeyRound],
    ['billing', 'Billing & invoices', 'Record receipts and prepare guest invoices.', ReceiptText],
    ['services', 'Guest services', 'Coordinate requests during a stay.', ConciergeBell],
  ],
  housekeeping: [
    ['housekeeping', 'Cleaning tasks', 'Review assignments and update cleaning progress.', Sparkles],
    ['rooms', 'Room readiness', 'Check room status before the next arrival.', BedDouble],
    ['maintenance', 'Maintenance issues', 'Report issues that need attention.', Wrench],
    ['notifications', 'Notifications', 'Stay up to date with hotel activity.', Bell],
  ],
  maintenance: [
    ['maintenance', 'Repair requests', 'Review issues and update repair progress.', Wrench],
    ['rooms', 'Room status', 'See which rooms are affected by maintenance.', BedDouble],
    ['notifications', 'Notifications', 'Keep track of hotel updates.', Bell],
    ['policies', 'Hotel policies', 'Check your property policies and guidance.', ShieldCheck],
  ],
};
const roleTitle = { manager: 'Management', receptionist: 'Front desk', housekeeping: 'Housekeeping', maintenance: 'Maintenance' };

function useStaffStats(role, hotel) {
  const enabled = Boolean(hotel?._id);
  const desk = ['manager', 'receptionist'].includes(role);
  const reservations = useQuery({
    queryKey: ['hms', 'dash-staff-res', hotel?._id],
    queryFn: () => get('reservations', { hotel: hotel._id, page: 1, limit: 100 }),
    enabled: enabled && desk,
  });
  const stays = useQuery({
    queryKey: ['hms', 'dash-staff-stays', hotel?._id],
    queryFn: () => get('stays', { hotel: hotel._id, page: 1, limit: 1, status: 'active' }),
    enabled: enabled && desk,
  });
  const cleaning = useQuery({
    queryKey: ['hms', 'dash-staff-hk', hotel?._id],
    queryFn: () => get('housekeeping', { hotel: hotel._id, page: 1, limit: 100 }),
    enabled: enabled && ['manager', 'housekeeping'].includes(role),
  });
  const repairs = useQuery({
    queryKey: ['hms', 'dash-staff-mt', hotel?._id],
    queryFn: () => get('maintenance', { hotel: hotel._id, page: 1, limit: 100 }),
    enabled: enabled && ['manager', 'maintenance', 'housekeeping'].includes(role),
  });
  const rows = reservations.data?.reservations || [];
  const now = today();
  const openWork = (data, key) => (data?.[key] || []).filter((row) => !['completed', 'resolved', 'cancelled', 'closed', 'verified'].includes(row.status)).length;
  return [
    desk && [CalendarCheck, 'Arrivals today', rows.filter((r) => r.checkIn === now && ['pending', 'confirmed'].includes(r.status)).length, 'Guests due to check in'],
    desk && [KeyRound, 'Departures today', rows.filter((r) => r.checkOut === now && r.status === 'checked_in').length, 'Guests checking out'],
    desk && [ClipboardList, 'Awaiting confirmation', rows.filter((r) => r.status === 'pending').length, 'Pending reservations'],
    desk && [BedDouble, 'In-house stays', stays.data?.pagination?.total ?? '—', 'Active stays right now'],
    ['manager', 'housekeeping'].includes(role) && [Sparkles, 'Open cleaning', cleaning.isPending ? '—' : openWork(cleaning.data, 'tasks'), 'Housekeeping tasks not finished'],
    ['manager', 'maintenance', 'housekeeping'].includes(role) && [Wrench, 'Open repairs', repairs.isPending ? '—' : openWork(repairs.data, 'requests'), 'Maintenance requests not resolved'],
  ]
    .filter(Boolean)
    .slice(0, 4);
}

function StaffDashboard() {
  const { user } = useAuth();
  const { hotel, hotels, setSelected } = useWorkspaceHotel();
  const items = tasks[user.role] || [];
  const stats = useStaffStats(user.role, hotel);
  const first = items[0]?.[0] || 'rooms';
  return (
    <>
      <section className="ws-hero ws-rise" style={{ gridTemplateColumns: '1fr' }}>
        <div className="ws-hero-copy">
          <p className="eyebrow">
            {hotel?.name || 'Luxury Star Hotel'} · {roleTitle[user.role]}
          </p>
          <h1>
            {greeting()}, <em>{user.name.split(' ')[0]}.</em>
          </h1>
          <p>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} — here is what needs your attention today.
          </p>
          <div className="ws-hero-actions">
            <Link className="button" to={`/user/operations?tab=${first}`}>
              Open your workspace <ArrowUpRight size={16} />
            </Link>
            <Link className="button secondary" to="/user/operations?tab=notifications">
              Notifications
            </Link>
            <HotelSwitch hotels={hotels} hotel={hotel} onChange={setSelected} />
          </div>
        </div>
      </section>

      {stats.length > 0 && (
        <div className="ws-stats">
          {stats.map(([Icon, name, value, hint], index) => (
            <Stat key={name} icon={Icon} label={name} value={value} hint={hint} className={`ws-rise-${index + 1}`} />
          ))}
        </div>
      )}

      <div className="ws-grid">
        <section className="ws-panel ws-rise ws-rise-1">
          <div className="ws-panel-head">
            <h2>Your daily workspace</h2>
            <span className="ws-pill">{roleTitle[user.role]}</span>
          </div>
          <div className="ws-actions" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', margin: 0 }}>
            {items.map(([tab, title, text, Icon]) => (
              <Link key={tab} className="ws-action" to={`/user/operations?tab=${tab}`}>
                <Icon aria-hidden="true" />
                <ArrowUpRight className="ws-arrow" aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </Link>
            ))}
          </div>
        </section>
        <Notifications hotel={hotel} />
      </div>

      <section className="ws-panel ws-rise">
        <div className="ws-panel-head">
          <h2>Stay connected</h2>
        </div>
        <div className="ws-hero-actions" style={{ marginTop: 0 }}>
          <Link className="button secondary" to="/user/hotels">
            Hotel details
          </Link>
          {user.role === 'manager' && (
            <Link className="button secondary" to="/user/staff">
              Hotel staff
            </Link>
          )}
          <Link className="button secondary" to="/user/media">
            Shared media
          </Link>
          <Link className="button secondary" to="/user/profile">
            Account settings
          </Link>
        </div>
      </section>
    </>
  );
}

export default function UserDashboard() {
  const { user } = useAuth();
  return user.role === 'user' ? <GuestDashboard /> : <StaffDashboard />;
}
