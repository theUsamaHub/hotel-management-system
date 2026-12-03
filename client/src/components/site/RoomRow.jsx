import { Link } from 'react-router-dom';
import { ArrowRight, BadgeDollarSign, CalendarCheck, Users } from 'lucide-react';
import { Reveal } from '../Common.jsx';
import { roomGallery } from './media.js';
import { formatMoney } from '../../utils/format.js';

/** One accommodation row in the Valora "Select a Room" layout. */
export default function RoomRow({ room, index, photos, hotel, linkId, note, children }) {
  const list = photos?.length ? photos : roomGallery(index);
  const [main, second = main, third = second] = list;
  const to = `/rooms/${linkId || room._id}?hotel=${hotel?._id || ''}`;
  return (
    <Reveal className="vh-room">
      <div className="vh-room-copy">
        <h3>{room.name}</h3>
        <div className="vh-room-specs">
          <span>Up to {room.capacity} guests</span>
          <i>|</i>
          <span>{formatMoney(room.rate, room.currency)} / night</span>
        </div>
        <p>{room.description || 'Contact the hotel for room details.'}</p>
        <div className="vh-room-actions">
          <Link to={to} className="vh-link">
            Room details <ArrowRight aria-hidden="true" />
          </Link>
          {children}
        </div>
        <ul className="vh-room-facts">
          <li>
            <Users aria-hidden="true" /> Sleeps up to {room.capacity}
          </li>
          <li>
            <BadgeDollarSign aria-hidden="true" /> {formatMoney(room.rate, room.currency)} per night · {room.currency}
          </li>
          <li>
            <CalendarCheck aria-hidden="true" /> {note || 'Availability confirmed when you book'}
          </li>
        </ul>
      </div>
      <div className="vh-room-media" data-tilt="5">
        <Link to={to} aria-label={`${room.name} details`}>
          <img src={main} alt={room.name} loading="lazy" />
        </Link>
        <div className="vh-room-thumbs">
          <div>
            <img src={second} alt="" loading="lazy" />
          </div>
          <div>
            <img src={third} alt="" loading="lazy" />
          </div>
        </div>
      </div>
    </Reveal>
  );
}
