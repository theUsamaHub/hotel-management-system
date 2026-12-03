import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { usePublicHotel, usePublicRoomTypes } from '../hooks/usePublicSite.js';
import { formatMoney } from '../utils/format.js';

export default function Pricing() {
  const [selected, setSelected] = useState('');
  const { hotels, hotel, hotelsQuery } = usePublicHotel(selected);
  const query = usePublicRoomTypes(hotel?._id);
  const roomTypes = query.data?.roomTypes || [];
  const featured = Math.min(1, roomTypes.length - 1);
  return (
    <>
      <PageHero
        crumbs={[[null, 'Rates']]}
        title={hotel ? `Rates at ${hotel.name}` : 'Room rates'}
        subtitle="Current starting rates come from active room types in the hotel inventory."
        image="/images/deluxe-room.jpg"
      />
      <section className="vh-section">
        <div className="vh-wrap">
          <SectionHead eyebrow="Per night" title="Choose your rate" />
          {hotels.length > 1 && (
            <div className="vh-toolbar">
              <label className="vh-pill">
                <span>Hotel:</span>
                <select value={hotel?._id || ''} onChange={(event) => setSelected(event.target.value)}>
                  {hotels.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name} · {item.city}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {hotelsQuery.isPending || query.isPending ? (
            <Loading text="Loading current room rates…" />
          ) : hotelsQuery.isError || query.isError ? (
            <Message type="error">Current rates could not be loaded. Please try again later.</Message>
          ) : !hotel ? (
            <div className="vh-empty">No active hotel properties are available.</div>
          ) : roomTypes.length ? (
            <div className="vh-grid">
              {roomTypes.map((room, index) => (
                <Reveal key={room._id} delay={(index % 3) + 1} className={`vh-card vh-plan${index === featured ? ' is-featured' : ''}`} data-tilt="6">
                  <div className="vh-card-body" style={{ gap: 20, padding: 32 }}>
                    <span className="vh-eyebrow">{index === featured ? 'Guest favourite' : `Up to ${room.capacity} guests`}</span>
                    <h3>{room.name}</h3>
                    <div className="vh-price" style={{ fontSize: 44 }}>
                      {formatMoney(room.rate, room.currency)}
                      <small>/ night</small>
                    </div>
                    <p>{room.description || 'Rate per night; final totals and applicable taxes are shown during booking.'}</p>
                    <ul className="vh-checks">
                      <li>Up to {room.capacity} guests</li>
                      <li>Active room type at {hotel.name}</li>
                      <li>Availability confirmed during booking</li>
                    </ul>
                    <div className="vh-card-foot">
                      <Link to={`/rooms/${room._id}?hotel=${hotel._id}`} className={index === featured ? 'vh-btn' : 'vh-btn vh-btn--ghost'} style={{ width: '100%' }}>
                        View room <ArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="vh-empty">No active room rates have been listed for this property.</div>
          )}
          <p className="vh-muted vh-center" style={{ marginTop: 32 }}>
            Rates are per night. The booking flow shows your reservation total and taxes before confirmation.
          </p>
        </div>
      </section>
    </>
  );
}
