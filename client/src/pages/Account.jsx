import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { hmsApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { formatDate } from '../utils/format.js';
import { Loading, Message } from '../components/Common.jsx';

export default function Account() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [hotel, setHotel] = useState('');
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    Promise.resolve().then(async () => {
      if (!alive) return;
      setLoading(true); setError('');
      try {
        const res = await hmsApi.reservations({ hotel, page: 1, limit: 50 });
        if (alive) setReservations(res.reservations || []);
      } catch (e) {
        if (alive) setError(getErrorMessage(e, 'Unable to load reservations.'));
      } finally {
        if (alive) setLoading(false);
      }
    });
    return () => { alive = false; };
  }, [hotel]);

  const shownReservations = hotel ? reservations : [];
  const shownLoading = hotel ? loading : false;
  const operationsPath = user?.role === 'admin' ? '/admin/operations' : '/user/operations';
  const invoicePath = user?.role === 'user' ? '/user/billing' : `${operationsPath}?tab=billing`;
  const profilePath = user?.role === 'admin' ? '/admin/profile' : '/user/profile';

  return (
    <>
      <div className="page-head">
        <div className="container">
          <div className="eyebrow">My Account</div>
          <h1 className="title">Welcome, {user?.name || 'Guest'}</h1>
          <p className="subtitle">View your profile and reservation activity.</p>
          <div className="t-hero-actions">
            <Link to={`${operationsPath}?tab=search`} className="btn">Find a room →</Link>
            <Link to={invoicePath} className="btn btn-outline">My invoices</Link>
            <Link to={profilePath} className="btn btn-outline">Account settings</Link>
          </div>
        </div>
      </div>
      <section className="section-sm">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3>Profile</h3>
            <div className="kv" style={{ marginTop: '.8rem' }}>
              <span>Name</span><span>{user?.name || '—'}</span>
              <span>Email</span><span>{user?.email || '—'}</span>
              <span>Role</span><span className="badge">{user?.role || '—'}</span>
              <span>Verified</span><span>{user?.isEmailVerified ? 'Yes' : 'No'}</span>
              <span>Status</span><span>{user?.isActive === false ? 'Inactive' : 'Active'}</span>
            </div>
            <hr className="sep" />
            <p className="muted" style={{ margin: 0 }}>Profile and session management actions are available through the secure account APIs (password change, sessions, verification).</p>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <h3 style={{ marginBottom: 0 }}>My Reservations</h3>
              <div style={{ minWidth: 220 }}>
                <select value={hotel} onChange={(e) => setHotel(e.target.value)}>
                  <option value="">Select hotel</option>
                  {hotels.map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}
                </select>
              </div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <Message type="error">{error}</Message>
              {shownLoading ? <Loading text="Loading reservations…" /> : (
                <div className="list">
                  {shownReservations.length ? shownReservations.map((r) => (
                    <div className="list-row" key={r._id}>
                      <div>
                        <h4>{r.reference || 'Reservation'}</h4>
                        <div className="muted">{formatDate(r.checkIn)} → {formatDate(r.checkOut)} · {r.occupants || r.quote?.occupants || 1} guest(s)</div>
                        <div className="muted" style={{ fontSize: '.9rem' }}>{r.room?.number ? `Room ${r.room.number}` : (r.quote?.roomNumber ? `Room ${r.quote.roomNumber}` : '')} {r.quote?.roomType ? `· ${r.quote.roomType}` : ''}</div>
                      </div>
                      <span className="badge">{r.status}</span>
                    </div>
                  )) : <div className="empty">No reservations found for the selected hotel.</div>}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
