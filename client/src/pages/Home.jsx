import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, ConciergeBell, KeyRound, ReceiptText, Star, Wrench } from 'lucide-react';
import PageHero, { SectionHead, Stars } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import BookingBar, { useStayPlanner } from '../components/site/BookingBar.jsx';
import { serviceImage } from '../components/site/media.js';
import RoomShowcase from '../components/site/RoomShowcase.jsx';
import HotelFilm from '../components/site/HotelFilm.jsx';
import { ExpandShowcase, ScrollWords } from '../components/site/Motion3D.jsx';
import {
  usePublicHotel,
  usePublicRoomTypes,
  usePublicServices,
  usePublicTestimonials,
  useSiteContent,
} from '../hooks/usePublicSite.js';
import { formatDate, formatMoney } from '../utils/format.js';

export default function Home() {
  const [selected, setSelected] = useState('');
  const { hotels, hotel, hotelsQuery } = usePublicHotel(selected);
  const homeQuery = useSiteContent('home');
  const aboutQuery = useSiteContent('about');
  const newsQuery = useSiteContent('news');
  const roomsQuery = usePublicRoomTypes(hotel?._id);
  const servicesQuery = usePublicServices(hotel?._id);
  const reviewsQuery = usePublicTestimonials(hotel?._id);
  const planner = useStayPlanner(hotel);

  const home = homeQuery.data?.content?.find((item) => item.slug === 'welcome') || homeQuery.data?.content?.[0];
  const story = aboutQuery.data?.content?.[0];
  const roomTypes = roomsQuery.data?.roomTypes || [];
  const services = servicesQuery.data?.services || [];
  const reviews = reviewsQuery.data?.reviews || [];
  const summary = reviewsQuery.data?.summary;
  const news = newsQuery.data?.content || [];
  const cheapest = roomTypes[0];

  return (
    <>
      <PageHero
        full
        eyebrow={hotel?.city ? `${hotel.city} · ${hotel.country}` : 'Luxury redefined'}
        title={home?.title || `Explore ${hotel?.name || 'Luxury Star Hotel'}`}
        subtitle={home?.summary || 'Luxury redefined — rooms, services and live rates, all in one place.'}
        image={home?.image || '/images/hero-hotel.jpg'}
      >
        <BookingBar
          hotels={hotels}
          hotelId={hotel?._id || ''}
          onHotel={setSelected}
          form={planner.form}
          onChange={planner.change}
          onSubmit={planner.goToBooking}
          busy={hotelsQuery.isPending}
        />
        {planner.error ? (
          <Message type="error">{planner.error}</Message>
        ) : (
          !planner.isAuthed && (
            <p className="vh-booking-note">
              Live availability opens after you <Link to="/login">sign in</Link> or <Link to="/register">create an account</Link>.
            </p>
          )
        )}
      </PageHero>

      <div className="vh-marquee" aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <span key={copy}>
              {['Luxury redefined', 'Rooms & suites', 'Fine dining', 'Wellness & spa', '24/7 concierge', 'Seamless check-in', hotel?.city || 'Your city escape'].map((item) => (
                <em key={item}>
                  {item} <i>✦</i>
                </em>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------ intro */}
      <section className="vh-section">
        <div className="vh-wrap">
          <div className="vh-intro">
            <Reveal className="vh-intro-copy">
              <span className="vh-eyebrow">{story?.category || 'The property'}</span>
              <h2>
                {story?.title || (
                  <>
                    A retreat where <em>comfort</em> meets calm.
                  </>
                )}
              </h2>
              <p>
                {story?.summary ||
                  (hotel
                    ? `${hotel.name} · ${hotel.address}, ${hotel.city}, ${hotel.country}`
                    : 'Thoughtful hospitality and connected details, from the first reservation to the final farewell.')}
              </p>
              <Link to="/about" className="vh-link">
                Discover our story <ArrowRight aria-hidden="true" />
              </Link>
            </Reveal>
            <Reveal className="vh-intro-media" delay={1} data-tilt="6">
              <img src={story?.image || '/images/about-1.jpg'} alt={story?.title || 'Hotel interior'} loading="lazy" />
              <img src="/images/about-2.jpg" alt="" loading="lazy" />
            </Reveal>
          </div>
          <Reveal className="vh-stats">
            <div className="vh-stat">
              <strong>{roomsQuery.isPending ? '—' : roomTypes.length}</strong>
              <span>Room types</span>
            </div>
            <div className="vh-stat">
              <strong>{cheapest ? formatMoney(cheapest.rate, cheapest.currency).replace(/\.00$/, '') : '—'}</strong>
              <span>Nightly from</span>
            </div>
            <div className="vh-stat">
              <strong>{servicesQuery.isPending ? '—' : services.length}</strong>
              <span>Guest services</span>
            </div>
            <div className="vh-stat">
              <strong>{summary?.count ? Number(summary.average).toFixed(1) : '—'}</strong>
              <span>{summary?.count ? `Rating · ${summary.count} reviews` : 'Guest rating'}</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------ scroll story (3D) */}
      <ScrollWords
        eyebrow="Our promise"
        text={`Nestled in the heart of ${hotel?.city || 'the city'}, *${hotel?.name || 'Luxury Star Hotel'}* is a *modern retreat* where comfort and calm exist in perfect harmony. Inspired by *the art of hospitality,* every stay offers a seamless blend of *thoughtful design,* attentive service and *world-class comfort.*`}
      />
      <ExpandShowcase image="/images/view-2.jpg" eyebrow="Get an" title="Experience">
        <p>Rooms, dining and guest services — arranged around the way you like to stay.</p>
        <Link className="vh-btn" to="/rooms">
          Explore rooms <ArrowRight aria-hidden="true" />
        </Link>
      </ExpandShowcase>

      {/* ------------------------------------------------ services accordion */}
      <section className="vh-section vh-section--night">
        <div className="vh-wrap">
          <Reveal>
            <SectionHead eyebrow="Activities & services" title={<>We have everything<br />you need.</>} />
          </Reveal>
          {hotelsQuery.isPending || servicesQuery.isPending ? (
            <Loading />
          ) : servicesQuery.isError ? (
            <Message type="error">The service catalog could not be loaded.</Message>
          ) : services.length ? (
            <ServiceAccordion services={services.slice(0, 5)} hotelId={hotel?._id} />
          ) : (
            <div className="vh-empty">No active services are listed yet.</div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------ rooms */}
      <section className="vh-section">
        <div className="vh-wrap">
          <Reveal>
            <SectionHead eyebrow="Accommodations" title="Select a room">
              Rates are loaded live from the hotel's current room catalog.
            </SectionHead>
          </Reveal>
          {hotelsQuery.isPending || roomsQuery.isPending ? (
            <Loading />
          ) : hotelsQuery.isError || roomsQuery.isError ? (
            <Message type="error">Room information could not be loaded.</Message>
          ) : roomTypes.length ? (
            <RoomShowcase roomTypes={roomTypes} hotel={hotel} />
          ) : (
            <div className="vh-empty">No active room types are listed yet.</div>
          )}
          <div className="vh-center" style={{ marginTop: 48 }}>
            <Link className="vh-btn vh-btn--ghost" to="/rooms">
              View all accommodations <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ member privileges */}
      <Privileges isAuthed={planner.isAuthed} />

      {/* ------------------------------------------------ band */}
      <section className="vh-band">
        <HotelFilm />
        <Reveal className="vh-wrap vh-band-inner">
          <span className="vh-eyebrow">{hotel?.name || 'Luxury Star Hotel'}</span>
          <h2>Peak serenity.</h2>
          <p>Slow mornings, attentive service and a room that feels like yours — reserve your dates and we take care of the rest.</p>
          <Link className="vh-btn" to="/rooms">
            Book your stay <ArrowRight aria-hidden="true" />
          </Link>
        </Reveal>
      </section>

      {/* ------------------------------------------------ reviews */}
      {(reviewsQuery.isPending || reviews.length > 0) && (
        <section className="vh-section vh-section--surface">
          <div className="vh-wrap">
            {reviewsQuery.isPending ? (
              <Loading />
            ) : reviewsQuery.isError ? (
              <Message type="error">Guest reviews could not be loaded.</Message>
            ) : (
              <>
                <Reveal className="vh-review-top">
                  <div className="vh-score">
                    <strong>{Number(summary?.average || 0).toFixed(1)}</strong>
                    <Stars value={summary?.average} />
                  </div>
                  <SectionHead left eyebrow="Guest stories" title="What our guests remember.">
                    {summary?.count} review{summary?.count === 1 ? '' : 's'} shared publicly by guests after their stay.
                  </SectionHead>
                </Reveal>
                <div className="vh-grid">
                  {reviews.slice(0, 3).map((review, index) => (
                    <Reveal key={review._id} delay={index + 1} className="vh-quote" data-tilt="6">
                      <Stars value={review.rating} />
                      <blockquote>“{review.comment}”</blockquote>
                      <div className="vh-person">
                        <span className="vh-avatar">{review.name.slice(0, 1)}</span>
                        <div>
                          <strong>{review.name}</strong>
                          <span>{formatDate(review.createdAt)}</span>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
                <div className="vh-center" style={{ marginTop: 40 }}>
                  <Link className="vh-link" to="/testimonials">
                    All reviews <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* ------------------------------------------------ journal */}
      <section className="vh-section">
        <div className="vh-wrap">
          <Reveal>
            <SectionHead eyebrow="Journal" title="Latest from the hotel" />
          </Reveal>
          {newsQuery.isPending ? (
            <Loading />
          ) : newsQuery.isError ? (
            <Message type="error">News could not be loaded.</Message>
          ) : news.length ? (
            <div className="vh-grid">
              {news.slice(0, 3).map((post, index) => (
                <Reveal key={post._id} delay={index + 1} className="vh-card" data-tilt="7">
                  <Link to={`/news/${post.slug}`} className="vh-card-media">
                    <img src={post.image || '/images/blog-1.jpg'} alt={post.title} loading="lazy" />
                  </Link>
                  <div className="vh-card-body">
                    <div className="vh-card-meta">
                      <span>{post.category || 'Hotel news'}</span>
                      <span>{formatDate(post.publishedAt)}</span>
                    </div>
                    <h3>{post.title}</h3>
                    <p>{post.summary}</p>
                    <div className="vh-card-foot">
                      <Link to={`/news/${post.slug}`} className="vh-link">
                        Read article <ArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="vh-empty">No news articles have been published.</div>
          )}
        </div>
      </section>
    </>
  );
}

// Every privilege below is a real feature of the guest account in this system.
const PRIVILEGES = [
  [CalendarCheck, 'Book in minutes', 'Search live availability for your dates and guests, choose your room and follow the confirmation from your account.'],
  [KeyRound, 'Effortless arrival', 'Reception allocates your room, issues your keys and records check-in, so you can head straight upstairs.'],
  [ConciergeBell, 'At your request', 'Order the services the hotel offers — room service, laundry, wake-up calls or transport — and track each one live.'],
  [ReceiptText, 'Transparent billing', 'See every room night, service and payment on your live bill, and keep a printable invoice after checkout.'],
  [Wrench, 'Swift care', 'Report a room issue during your stay and follow it until our maintenance team has it resolved.'],
  [Star, 'Your voice matters', 'Rate your stay and share feedback after checkout — management reviews every comment.'],
];

function Privileges({ isAuthed }) {
  return (
    <section className="vh-section vh-section--surface vh-vip">
      <div className="vh-wrap">
        <Reveal>
          <SectionHead eyebrow="Member privileges" title={<>One account. <em>Every detail</em> handled.</>}>
            Your guest account connects you to the hotel team from the first booking to the final invoice.
          </SectionHead>
        </Reveal>
        <div className="vh-vip-grid">
          {PRIVILEGES.map(([Icon, title, text], index) => (
            <Reveal key={title} delay={(index % 3) + 1} className="vh-vip-card" data-tilt="6">
              <span className="vh-vip-num">{String(index + 1).padStart(2, '0')}</span>
              <Icon aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>
        <div className="vh-center" style={{ marginTop: 48 }}>
          <Link className="vh-btn" to={isAuthed ? '/account' : '/register'}>
            {isAuthed ? 'Open my account' : 'Become a member'} <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ServiceAccordion({ services, hotelId }) {
  const [active, setActive] = useState(0);
  return (
    <>
      <div className="vh-tabs" role="tablist" aria-label="Hotel services">
        {services.map((service, index) => (
          <button
            key={service._id}
            type="button"
            role="tab"
            className="vh-tab"
            aria-selected={active === index}
            onClick={() => setActive(index)}
          >
            {service.name}
          </button>
        ))}
      </div>
      <div className="vh-accordion">
        {services.map((service, index) => (
          <div
            key={service._id}
            className={`vh-panel${active === index ? ' is-active' : ''}`}
            onClick={() => setActive(index)}
            onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && setActive(index)}
            role="button"
            tabIndex={active === index ? -1 : 0}
            aria-label={active === index ? undefined : `Show ${service.name}`}
          >
            <img src={serviceImage(service, index)} alt="" loading="lazy" />
            <div className="vh-panel-label">
              <span>{service.name}</span>
              <div className="vh-panel-detail">
                <p>{service.description || 'Ask the hotel team for details about this service.'}</p>
                <div className="vh-panel-row">
                  <strong>{formatMoney(service.unitPrice, service.currency)}</strong>
                  <Link className="vh-link" to={`/services/${service._id}?hotel=${hotelId}`}>
                    Explore <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
