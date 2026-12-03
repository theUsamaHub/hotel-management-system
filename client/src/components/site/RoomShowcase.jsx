import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BedDouble, CalendarCheck, Users } from 'lucide-react';
import { formatMoney } from '../../utils/format.js';
import { roomPhotos } from './media.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Home "Select a room" showcase. Each room is a large card that sticks under
 * the header; the next card slides up over it while the previous one eases
 * back (scales down and dims). Cards reveal their photo with a curtain wipe
 * the first time they enter the screen.
 */
export default function RoomShowcase({ roomTypes, hotel, limit = 3 }) {
  const listRef = useRef(null);
  const rooms = roomTypes.slice(0, limit);

  // Reveal on first view.
  useEffect(() => {
    const cards = [...(listRef.current?.querySelectorAll('.rs-card') || [])];
    if (!cards.length) return undefined;
    if (typeof IntersectionObserver === 'undefined' || reducedMotion()) {
      cards.forEach((card) => card.classList.add('is-in'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.25 },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [rooms.length]);

  // Stacking: how much of each card is covered by the next one (0–1) → --s.
  useEffect(() => {
    const list = listRef.current;
    if (!list || reducedMotion()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const cards = [...list.querySelectorAll('.rs-card')];
      cards.forEach((card, index) => {
        const next = cards[index + 1];
        if (!next) return card.style.setProperty('--s', '0');
        const here = card.getBoundingClientRect();
        const covered = 1 - (next.getBoundingClientRect().top - here.top) / Math.max(1, here.height);
        card.style.setProperty('--s', Math.min(1, Math.max(0, covered)).toFixed(3));
        return undefined;
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [rooms.length]);

  return (
    <ol className="rs-list" ref={listRef}>
      {rooms.map((room, index) => {
        const photos = roomPhotos(room, roomTypes);
        const to = `/rooms/${room._id}?hotel=${hotel?._id || ''}`;
        return (
          <li key={room._id} className="rs-card" style={{ '--i': index }}>
            <article className="rs-inner">
              <Link to={to} className="rs-media" aria-label={`${room.name} — view room`}>
                <img src={photos[0]} alt={room.name} loading="lazy" />
                <span className="rs-curtain" aria-hidden="true" />
                <span className="rs-price">
                  <small>From</small>
                  {formatMoney(room.rate, room.currency).replace(/\.00$/, '')}
                  <small>/ night</small>
                </span>
                <span className="rs-view" aria-hidden="true">
                  <ArrowUpRight />
                </span>
              </Link>

              <div className="rs-body">
                <span className="rs-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="rs-eyebrow">
                  {String(index + 1).padStart(2, '0')} / {String(rooms.length).padStart(2, '0')} · {hotel?.name || 'Accommodation'}
                </span>
                <h3 className="rs-title">{room.name}</h3>
                <div className="rs-chips">
                  <span>
                    <Users aria-hidden="true" /> Up to {room.capacity} guests
                  </span>
                  <span>
                    <BedDouble aria-hidden="true" /> {room.currency} {(room.rate / 100).toLocaleString()} nightly
                  </span>
                </div>
                <p className="rs-desc">{room.description || 'A calm, comfortable room with everything you need for a restful stay.'}</p>
                <div className="rs-thumbs" aria-hidden="true">
                  {photos.slice(1, 4).map((src, i) => (
                    <span key={src} style={{ '--t': i }}>
                      <img src={src} alt="" loading="lazy" />
                    </span>
                  ))}
                </div>
                <div className="rs-actions">
                  <Link to={to} className="vh-btn">
                    View room <ArrowRight aria-hidden="true" />
                  </Link>
                  <Link to={`${to}#reserve`} className="vh-link">
                    <CalendarCheck aria-hidden="true" /> Check availability
                  </Link>
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
