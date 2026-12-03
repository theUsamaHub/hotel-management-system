import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function SiteFooter({ hotel }) {
  const brand = hotel?.name || 'Luxury Star';
  return (
    <footer className="vh-footer">
      <div className="vh-wrap">
        <div className="vh-footer-cta">
          <div>
            <span className="vh-eyebrow">Reservations</span>
            <h2>Luxury redefined, one stay at a time.</h2>
          </div>
          <Link className="vh-btn" to="/rooms">
            Plan your stay <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <div className="vh-footer-grid">
          <div>
            <Link to="/" className="vh-logo" style={{ justifySelf: 'start' }}>
              <img src="/logo.svg" alt="" />
              {brand}
            </Link>
            <p>Explore the hotel's rooms, services and current rates, or contact the property team directly.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <nav aria-label="Explore the hotel">
              <Link to="/about">About</Link>
              <Link to="/rooms">Accommodations</Link>
              <Link to="/services">Services</Link>
              <Link to="/gallery">Gallery</Link>
              <Link to="/pricing">Rates</Link>
              <Link to="/news">Journal</Link>
            </nav>
          </div>
          <div>
            <h4>Guests</h4>
            <nav aria-label="Guest links">
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create account</Link>
              <Link to="/account">My account</Link>
              <Link to="/testimonials">Reviews</Link>
              <Link to="/faq">FAQ</Link>
            </nav>
          </div>
          <div>
            <h4>Contact</h4>
            <address>
              {hotel ? (
                <>
                  <span>{hotel.address}</span>
                  <span>
                    {hotel.city}, {hotel.country}
                  </span>
                  {hotel.phone && <a href={`tel:${hotel.phone}`}>{hotel.phone}</a>}
                  {hotel.email && <a href={`mailto:${hotel.email}`}>{hotel.email}</a>}
                </>
              ) : (
                <span>Hotel contact details are not available yet.</span>
              )}
            </address>
          </div>
        </div>
      </div>
      <div className="vh-footer-word" aria-hidden="true" style={{ fontSize: `min(15vw, ${(190 / Math.max(brand.length, 1)).toFixed(2)}vw)` }}>
        {brand}
      </div>
      <div className="vh-wrap">
        <div className="vh-footer-bottom">
          <span>© {new Date().getFullYear()} {brand}. All rights reserved.</span>
          <span className="vh-footer-legal">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Booking terms</Link>
            <span>Powered by LuxuryStay HMS</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
