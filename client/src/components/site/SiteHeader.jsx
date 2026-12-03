import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import ThemeToggle from '../ThemeToggle.jsx';

export const SITE_LINKS = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/rooms', 'Accommodations'],
  ['/services', 'Services'],
  ['/gallery', 'Gallery'],
  ['/pricing', 'Rates'],
  ['/team', 'Our team'],
  ['/testimonials', 'Reviews'],
  ['/news', 'Journal'],
  ['/faq', 'FAQ'],
  ['/contact', 'Contact'],
];

export default function SiteHeader({ hotel }) {
  const { user, isAuthed, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const brand = hotel?.name || 'Luxury Star';
  const workspace = user?.role === 'admin' ? '/admin/operations' : '/user/operations';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function signOut() {
    setOpen(false);
    await logout();
    navigate('/');
  }

  return (
    <header className={`vh-header${scrolled || open ? ' is-solid' : ''}`}>
      <div className="vh-header-bar">
        <button
          type="button"
          className="vh-cell vh-cell--first"
          aria-expanded={open}
          aria-controls="vh-site-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          <span className="vh-cell-text">{open ? 'Close' : 'Menu'}</span>
        </button>
        <NavLink className="vh-cell vh-hide-md" to="/rooms">Rooms</NavLink>
        <NavLink className="vh-cell vh-hide-md" to="/services">Services</NavLink>
        <Link to="/" className="vh-logo" aria-label={`${brand} home`}>
          <img src="/logo.svg" alt="" />
          {brand}
        </Link>
        <NavLink className="vh-cell vh-hide-md" to="/contact">Contacts</NavLink>
        {isAuthed ? (
          <NavLink className="vh-cell vh-hide-md" to="/account">{user?.name?.split(' ')[0] || 'Account'}</NavLink>
        ) : (
          <NavLink className="vh-cell vh-hide-md" to="/login">Sign in</NavLink>
        )}
        <ThemeToggle className="vh-cell vh-theme" />
        <Link className="vh-cell vh-cell--cta" to={isAuthed ? workspace : '/rooms'}>
          <span className="vh-cell-text">Booking</span> <ArrowRight aria-hidden="true" />
        </Link>
      </div>

      <div id="vh-site-menu" className={`vh-menu${open ? ' is-open' : ''}`} aria-hidden={!open} inert={!open}>
        <nav className="vh-menu-links" aria-label="Main navigation">
          {SITE_LINKS.map(([to, label], index) => (
            <NavLink key={to} to={to} end={to === '/'} style={{ transitionDelay: open ? `${index * 40}ms` : '0ms' }}>
              {label}
            </NavLink>
          ))}
        </nav>
        <aside className="vh-menu-aside">
          <figure>
            <img src="/images/hero-hotel.jpg" alt="" loading="lazy" />
          </figure>
          <div className="vh-menu-meta">
            <span className="vh-eyebrow">{hotel?.city ? `${hotel.city} · ${hotel.country}` : 'Reservations'}</span>
            {hotel?.address && <span>{hotel.address}</span>}
            {hotel?.phone && <a href={`tel:${hotel.phone}`}>{hotel.phone}</a>}
            {hotel?.email && <a href={`mailto:${hotel.email}`}>{hotel.email}</a>}
          </div>
          <div className="vh-menu-actions">
            {isAuthed ? (
              <>
                <Link className="vh-btn" to={workspace}>
                  {user?.role === 'user' ? 'Book a stay' : 'Hotel operations'} <ArrowRight aria-hidden="true" />
                </Link>
                <Link className="vh-btn vh-btn--ghost" to="/account">My account</Link>
                {['admin', 'manager', 'receptionist'].includes(user?.role) && (
                  <Link className="vh-btn vh-btn--ghost" to="/dashboard">Dashboard</Link>
                )}
                <button type="button" className="vh-btn vh-btn--ghost" onClick={signOut}>Logout</button>
              </>
            ) : (
              <>
                <Link className="vh-btn" to="/register">Create account <ArrowRight aria-hidden="true" /></Link>
                <Link className="vh-btn vh-btn--ghost" to="/login">Sign in</Link>
              </>
            )}
          </div>
        </aside>
      </div>
    </header>
  );
}
