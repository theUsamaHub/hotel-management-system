import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { adminApi, hmsApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { formatDate } from '../utils/format.js';
import { Loading, Message } from '../components/Common.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [hotel, setHotel] = useState('');
  const [reservations, setReservations] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await hmsApi.hotels({ page: 1, limit: 100 });
        if (!alive) return;
        const hs = res.hotels || [];
        setHotels(hs);
        if (hs[0]?._id) setHotel(hs[0]._id);
      } catch (e) {
        if (alive) setError(getErrorMessage(e, 'Unable to load hotels.'));
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!hotel) return;
    let alive = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const tasks = [hmsApi.reservations({ hotel, page: 1, limit: 20 })];
        if (isAdmin) tasks.push(adminApi.dashboard({ hotel, days: 30, currency: 'USD', convert: 'false' }).catch((e) => ({ __error: getErrorMessage(e) })));
        const [resv, dashRes] = await Promise.all(tasks);
        if (!alive) return;
        setReservations(resv.reservations || []);
        if (isAdmin) {
          if (dashRes?.__error) {
            setDashboard(null);
            setError((prev) => prev || dashRes.__error);
          } else {
            setDashboard(dashRes?.dashboard || null);
          }
        }
      } catch (e) {
        if (alive) setError(getErrorMessage(e, 'Unable to load dashboard data.'));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [hotel, isAdmin]);

  return (
    <>
      <div className="page-head">
        <div className="container">
          <div className="eyebrow">Operations</div>
          <h1 className="title">Dashboard</h1>
          <p className="subtitle">Live operational data for your authorized hotel scope.</p>
        </div>
      </div>
      <section className="section-sm">
        <div className="container">
          <div className="card" style={{ marginBottom: '1.2rem', maxWidth: 520 }}>
            <div className="field">
              <label>Hotel</label>
              <select value={hotel} onChange={(e) => setHotel(e.target.value)}>
                <option value="">Select hotel</option>
                {hotels.map((h) => <option key={h._id} value={h._id}>{h.name} {h.city ? `— ${h.city}` : ''}</option>)}
              </select>
            </div>
          </div>
          <Message type="error">{error}</Message>
          {loading && <Loading text="Loading dashboard…" />}

          {!loading && isAdmin && dashboard && (
            <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
              {[
                ['Hotels', dashboard.hotels?.length ?? '—'],
                ['Rooms', dashboard.rooms?.total ?? dashboard.inventory?.totalRooms ?? '—'],
                ['Bookings', dashboard.bookings?.total ?? dashboard.reservations?.total ?? '—'],
                ['Pending', dashboard.bookings?.pending ?? dashboard.reservations?.pending ?? '—'],
              ].map(([label, value]) => (
                <div className="card" key={label}><div className="muted">{label}</div><div className="stat">{String(value)}</div></div>
              ))}
            </div>
          )}

          {!loading && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Recent Reservations</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Reference</th><th>Guest</th><th>Check-in</th><th>Check-out</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {reservations.length ? reservations.map((r) => (
                      <tr key={r._id}>
                        <td>{r.reference || r._id}</td>
                        <td>{r.contact?.name || r.guest?.name || '—'}</td>
                        <td>{formatDate(r.checkIn)}</td>
                        <td>{formatDate(r.checkOut)}</td>
                        <td><span className="badge">{r.status}</span></td>
                      </tr>
                    )) : <tr><td colSpan={5} className="muted">No reservations found.</td></tr>}
                  </tbody>
                </table>
              </div>
              {!isAdmin && <p className="muted" style={{ marginTop: '.8rem' }}>Showing data available to your role and hotel scope.</p>}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
