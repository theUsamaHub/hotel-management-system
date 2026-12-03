import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    // `vh` here too, because the workspace layouts also render this page.
    <section className="vh vh-section" style={{ display: 'grid', placeItems: 'center', paddingTop: 140 }}>
      <div className="vh-wrap vh-center" style={{ display: 'grid', gap: 22, justifyItems: 'center' }}>
        <span className="vh-eyebrow">Error 404</span>
        <div className="vh-big404">404</div>
        <h1 style={{ fontStyle: 'italic', fontSize: 'clamp(32px, 4vw, 52px)' }}>This page took the scenic route.</h1>
        <p className="vh-muted">The page you are looking for does not exist or has been moved.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/" className="vh-btn">
            Back to home <ArrowRight aria-hidden="true" />
          </Link>
          <Link to="/rooms" className="vh-btn vh-btn--ghost">
            Browse rooms
          </Link>
        </div>
      </div>
    </section>
  );
}
