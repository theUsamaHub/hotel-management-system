import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  ConciergeBell,
  Expand,
  KeyRound,
  MapPin,
  ReceiptText,
  Share2,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import BookingBar, { useStayPlanner } from '../components/site/BookingBar.jsx';
import { ScrollWords, leaveProgress, stickyProgress, useScrollVar } from '../components/site/Motion3D.jsx';
import { roomPhotos } from '../components/site/media.js';
import { usePublicHotel, usePublicRoomTypes, usePublicServices } from '../hooks/usePublicSite.js';
import { formatMoney } from '../utils/format.js';

const TOUR_CAPTIONS = ['The room', 'Light & space', 'The details', 'Unwind', 'Evening calm', 'Arrival', 'Comfort', 'Your stay'];
const caption = (i) => TOUR_CAPTIONS[i % TOUR_CAPTIONS.length];

// Included with every stay — each one is a real feature of this hotel system.
const INCLUDED = [
  [KeyRound, 'Smooth check-in', 'Reception allocates your room and issues your keys on arrival.'],
  [Sparkles, 'Daily housekeeping', 'Our housekeeping team keeps your room fresh throughout your stay.'],
  [ConciergeBell, 'Services on request', 'Order dining, laundry or transport from your guest account.'],
  [Wrench, 'Swift maintenance', 'Report any issue and follow it until it is resolved.'],
  [ReceiptText, 'Live bill & invoice', 'Every charge visible as it happens, with a printable invoice.'],
  [BedDouble, 'Flexible booking', 'Change or cancel eligible reservations online.'],
];

/** Counts up from 0 the first time the number scrolls into view. */
function CountUp({ value, format = (n) => Math.round(n).toLocaleString(), duration = 1400 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return undefined;
    }
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        setShown(value * (1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);
  return <span ref={ref}>{format(shown)}</span>;
}

function Hero({ room, hotel, image, onReserve, onShare, copied }) {
  const ref = useRef(null);
  useScrollVar(ref, leaveProgress);
  const words = room.name.split(' ');
  return (
    <section ref={ref} className="rv-hero">
      <div className="rv-hero-media">
        <img src={image} alt={room.name} fetchPriority="high" />
      </div>
      <div className="vh-wrap rv-hero-inner">
        <nav className="vh-crumbs rv-crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/rooms">Accommodations</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{room.name}</span>
        </nav>
        <h1 className="rv-title" aria-label={room.name}>
          {words.map((word, i) => (
            <span key={`${word}-${i}`} className="rv-word" aria-hidden="true">
              <span style={{ '--i': i }}>{word}</span>
            </span>
          ))}
        </h1>
        <p className="rv-sub">
          {hotel?.name}
          {hotel?.city ? ` · ${hotel.city}` : ''} · up to {room.capacity} guests
        </p>
        <div className="rv-hero-actions">
          <button type="button" className="vh-btn" onClick={onReserve}>
            Reserve this room <ArrowRight aria-hidden="true" />
          </button>
          <button type="button" className="vh-btn vh-btn--ghost" onClick={onShare}>
            <Share2 aria-hidden="true" /> {copied ? 'Link copied' : 'Share'}
          </button>
        </div>
      </div>
      <aside className="rv-price-card" aria-label="Starting rate">
        <span>From</span>
        <strong>{formatMoney(room.rate, room.currency).replace(/\.00$/, '')}</strong>
        <small>per night · {room.currency}</small>
      </aside>
      <a href="#rv-story" className="rv-scroll" aria-label="Scroll to room details">
        <ArrowDown aria-hidden="true" />
      </a>
    </section>
  );
}

/** Sticky summary that slides in once the hero has scrolled away. */
function StickyBar({ room, onReserve }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // Visible after the hero, hidden again while the booking card itself is on screen.
    const onScroll = () => {
      const card = document.getElementById('reserve')?.getBoundingClientRect();
      const bookingVisible = card && card.top < window.innerHeight * 0.8 && card.bottom > 0;
      setShow(window.scrollY > window.innerHeight * 0.75 && !bookingVisible);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className={`rv-bar${show ? ' is-visible' : ''}`} aria-hidden={!show}>
      <div className="vh-wrap rv-bar-inner">
        <strong>{room.name}</strong>
        <span>
          <Users aria-hidden="true" /> {room.capacity} guests
        </span>
        <span className="rv-bar-price">
          {formatMoney(room.rate, room.currency)} <small>/ night</small>
        </span>
        <button type="button" className="vh-btn" onClick={onReserve} tabIndex={show ? 0 : -1}>
          Reserve <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Vertical scroll drives a horizontal photo track (pinned "room tour"). */
function Tour({ images, name, onOpen }) {
  const ref = useRef(null);
  useScrollVar(ref, stickyProgress);
  return (
    <section ref={ref} className="rv-tour" style={{ '--n': images.length }}>
      <div className="rv-tour-sticky">
        <div className="vh-wrap rv-tour-head">
          <span className="vh-eyebrow">Room tour</span>
          <h2>
            Take a look <em>around.</em>
          </h2>
        </div>
        <div className="rv-tour-track">
          {images.map((src, i) => (
            <button key={src} type="button" className="rv-slide" onClick={() => onOpen(i)} aria-label={`Open photo ${i + 1}: ${caption(i)}`}>
              <img src={src} alt={`${name} — ${caption(i)}`} loading="lazy" />
              <span className="rv-slide-cap">
                <small>{String(i + 1).padStart(2, '0')}</small> {caption(i)}
              </span>
              <Expand className="rv-slide-zoom" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="rv-tour-progress" aria-hidden="true">
          <i />
        </div>
      </div>
    </section>
  );
}

function Lightbox({ images, index, setIndex, name }) {
  const step = useCallback((delta) => setIndex((i) => (i + delta + images.length) % images.length), [images.length, setIndex]);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setIndex(-1);
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [setIndex, step]);
  return (
    <div className="vh-lightbox" role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={() => setIndex(-1)}>
      <figure key={index} onClick={(event) => event.stopPropagation()}>
        <img src={images[index]} alt={`${name} — ${caption(index)}`} />
        <figcaption>
          <span className="vh-eyebrow">{name}</span> {caption(index)}
          <small>
            {index + 1} / {images.length}
          </small>
        </figcaption>
      </figure>
      <button type="button" className="vh-lb-btn vh-lb-close" onClick={() => setIndex(-1)} aria-label="Close" autoFocus>
        <X aria-hidden="true" />
      </button>
      <button type="button" className="vh-lb-btn vh-lb-prev" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo">
        <ChevronLeft aria-hidden="true" />
      </button>
      <button type="button" className="vh-lb-btn vh-lb-next" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo">
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}

export default function RoomDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { hotel, hotelsQuery } = usePublicHotel(params.get('hotel') || '');
  const query = usePublicRoomTypes(hotel?._id);
  const servicesQuery = usePublicServices(hotel?._id);
  const planner = useStayPlanner(hotel);
  const [copied, setCopied] = useState(false);
  const [photo, setPhoto] = useState(-1);
  const roomTypes = query.data?.roomTypes || [];
  const room = roomTypes.find((item) => item._id === id);
  const { hash } = useLocation();

  // Links ending in #reserve (e.g. "Check availability" on the home page) land on the booking card.
  useEffect(() => {
    if (!room || hash !== '#reserve') return undefined;
    const timer = setTimeout(() => document.getElementById('reserve')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 500);
    return () => clearTimeout(timer);
  }, [room, hash]);

  if (hotelsQuery.isPending || query.isPending) {
    return (
      <div className="rv-loading">
        <span className="rv-loading-ring" />
        <Loading text="Preparing your room…" />
      </div>
    );
  }
  if (query.isError || !room) {
    return (
      <>
        <PageHero crumbs={[['/rooms', 'Accommodations'], [null, 'Unavailable']]} title="Room unavailable" />
        <section className="vh-section vh-section--tight">
          <div className="vh-wrap vh-center">
            <Message type="error">This room type is not active or could not be loaded.</Message>
            <Link to="/rooms" className="vh-btn">
              Back to rooms <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      </>
    );
  }

  const tour = roomPhotos(room, roomTypes);
  const services = servicesQuery.data?.services || [];
  const others = roomTypes.filter((item) => item._id !== room._id).slice(0, 3);
  const total = room.rate * planner.nights;

  const reserve = () => document.getElementById('reserve')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: room.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the visitor cancelled sharing */
    }
  }

  return (
    <>
      <Hero room={room} hotel={hotel} image={tour[0]} onReserve={reserve} onShare={share} copied={copied} />
      <StickyBar room={room} onReserve={reserve} />

      <div id="rv-story">
        <ScrollWords eyebrow="The space" text={room.description || `${room.name} — a calm, comfortable room for up to ${room.capacity} guests.`} />
      </div>

      {/* ------------------------------------------------ numbers */}
      <section className="vh-wrap rv-stats">
        <Reveal className="rv-stat">
          <strong>
            <CountUp value={room.capacity} />
          </strong>
          <span>Guests</span>
        </Reveal>
        <Reveal className="rv-stat" delay={1}>
          <strong>
            <CountUp value={room.rate / 100} format={(n) => formatMoney(Math.round(n) * 100, room.currency).replace(/\.00$/, '')} />
          </strong>
          <span>Per night</span>
        </Reveal>
        <Reveal className="rv-stat" delay={2}>
          <strong>
            <CountUp value={services.length} />
          </strong>
          <span>Services on request</span>
        </Reveal>
        <Reveal className="rv-stat" delay={3}>
          <strong>24/7</strong>
          <span>Guest support</span>
        </Reveal>
      </section>

      <Tour images={tour} name={room.name} onOpen={setPhoto} />

      {/* ------------------------------------------------ included + booking */}
      <section className="vh-section vh-section--night" id="reserve">
        <div className="vh-wrap rv-book">
          <div>
            <Reveal>
              <SectionHead left eyebrow="With every stay" title={<>Everything <em>taken care of.</em></>} />
            </Reveal>
            <div className="rv-included">
              {INCLUDED.map(([Icon, title, text], i) => (
                <Reveal key={title} className="rv-inc" delay={(i % 3) + 1} data-tilt="5">
                  <Icon aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>

            <Reveal>
              <h3 className="vh-label rv-services-title">Add to your stay</h3>
            </Reveal>
            {servicesQuery.isPending ? (
              <Loading />
            ) : services.length ? (
              <ul className="rv-services">
                {services.map((service, i) => (
                  <Reveal as="li" key={service._id} delay={(i % 3) + 1}>
                    <Check aria-hidden="true" />
                    <Link to={`/services/${service._id}?hotel=${hotel._id}`}>{service.name}</Link>
                    <span>{formatMoney(service.unitPrice, service.currency)}</span>
                  </Reveal>
                ))}
              </ul>
            ) : (
              <p className="vh-muted">The hotel has not listed guest services yet.</p>
            )}
          </div>

          <Reveal delay={1} className="vh-aside-card rv-book-card">
            <div className="rv-book-img">
              <img src={tour[1] || tour[0]} alt="" loading="lazy" />
              <span className="vh-tag">{room.name}</span>
            </div>
            <span className="vh-eyebrow">Plan your stay</span>
            <BookingBar form={planner.form} onChange={planner.change} onSubmit={planner.goToBooking} solid label="Check availability" />
            <dl className="rv-estimate">
              <dt>
                {formatMoney(room.rate, room.currency)} × {planner.nights} night{planner.nights === 1 ? '' : 's'}
              </dt>
              <dd>{formatMoney(total, room.currency)}</dd>
              <dt className="rv-estimate-total">Estimated room total</dt>
              <dd className="rv-estimate-total" key={total}>
                {formatMoney(total, room.currency)}
              </dd>
            </dl>
            <small className="vh-muted">Taxes and final availability are confirmed in the booking flow.</small>
            <Message type="error">{planner.error}</Message>
            {!planner.isAuthed && <p className="vh-muted">You will be asked to sign in before checking live availability.</p>}
            <p className="rv-location">
              <MapPin aria-hidden="true" /> {hotel ? `${hotel.address}, ${hotel.city}` : 'Hotel location'}
            </p>
          </Reveal>
        </div>
      </section>

      {others.length > 0 && (
        <section className="vh-section">
          <div className="vh-wrap">
            <SectionHead eyebrow="Accommodations" title="You may also like" />
            <div className="vh-grid">
              {others.map((item) => (
                <Reveal key={item._id} className="vh-card" data-tilt="7">
                  <Link to={`/rooms/${item._id}?hotel=${hotel._id}`} className="vh-card-media">
                    <img src={roomPhotos(item, roomTypes)[0]} alt={item.name} loading="lazy" />
                  </Link>
                  <div className="vh-card-body">
                    <h3>{item.name}</h3>
                    <p>Up to {item.capacity} guests</p>
                    <div className="vh-card-foot">
                      <span className="vh-price">
                        {formatMoney(item.rate, item.currency)}
                        <small>/ night</small>
                      </span>
                      <Link to={`/rooms/${item._id}?hotel=${hotel._id}`} className="vh-link">
                        View <ArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {photo >= 0 && <Lightbox images={tour} index={photo} setIndex={setPhoto} name={room.name} />}
    </>
  );
}
