import AuthBackdrop from './AuthBackdrop.jsx';
import { usePublicHotel } from '../hooks/usePublicSite.js';
import { CalendarDays, ShieldCheck, Sparkles } from 'lucide-react';

export default function AuthShell({ children, variant = 'login' }) {
  const { hotel } = usePublicHotel();
  return (
    <div className={`auth-stage auth-stage--${variant}`}>
      <AuthBackdrop variant={variant} />
      <main className="auth-stage-inner">
        <aside className="auth-stage-story" aria-label="Guest experience">
          <span className="auth-story-kicker"><Sparkles size={15} /> A more considered stay</span>
          <h1>Make room for <em>something</em> special.</h1>
          <p>
            Discover a room, plan your visit, and keep the details of your stay together in one place.
          </p>
          <div className="auth-story-perks">
            <span><CalendarDays size={17} /> Easy reservations</span>
            <span><ShieldCheck size={17} /> Your account, protected</span>
          </div>
          <div className="auth-story-signoff">
            <span className="auth-story-rule" />
            <span>{hotel?.name || 'Luxury Star Hotel'}</span>
          </div>
        </aside>
        <div className="auth-glass auth-paper">
          <div className="auth-brand-row">
            <img src="/logo.svg" alt="" />
            <span>{hotel?.name || 'Hotel'}</span>
            <small>MEMBER ACCESS</small>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
