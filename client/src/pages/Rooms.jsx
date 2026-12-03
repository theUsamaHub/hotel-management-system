import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Loading, Message } from '../components/Common.jsx';
import BookingBar, { useStayPlanner } from '../components/site/BookingBar.jsx';
import RoomRow from '../components/site/RoomRow.jsx';
import { roomPhotos } from '../components/site/media.js';
import { usePublicHotel, usePublicRoomTypes } from '../hooks/usePublicSite.js';
import { getErrorMessage } from '../api/client.js';
import { hmsApi } from '../api/index.js';
import { formatMoney } from '../utils/format.js';

const SORTS = {
  'price-asc': ['Lowest price', (a, b) => a.rate - b.rate],
  'price-desc': ['Highest price', (a, b) => b.rate - a.rate],
  capacity: ['Most guests', (a, b) => b.capacity - a.capacity],
  name: ['Name', (a, b) => a.name.localeCompare(b.name)],
};

export default function Rooms() {
  const [selected, setSelected] = useState('');
  const [sort, setSort] = useState('price-asc');
  const [minGuests, setMinGuests] = useState(0);
  const [availability, setAvailability] = useState(null);
  const { hotels, hotel, hotelsQuery } = usePublicHotel(selected);
  const query = usePublicRoomTypes(hotel?._id);
  const planner = useStayPlanner(hotel);
  const navigate = useNavigate();
  const roomTypes = useMemo(() => query.data?.roomTypes || [], [query.data]);

  // Signed-in guests get live availability from /hms/availability right here.
  const search = useMutation({
    mutationFn: () =>
      hmsApi.availability({ hotel: hotel._id, ...planner.form, occupants: Number(planner.form.occupants), page: 1, limit: 100 }),
    onSuccess: (result) => {
      setAvailability(result.rooms || []);
      planner.setError('');
    },
    onError: (reason) => planner.setError(getErrorMessage(reason, 'Unable to check room availability.')),
  });

  function change(field, value) {
    planner.change(field, value);
    setAvailability(null);
  }

  function submit(event) {
    event.preventDefault();
    setAvailability(null);
    if (!planner.isAuthed) return planner.goToBooking();
    if (!planner.validate()) return undefined;
    if (!hotel) return planner.setError('Choose a hotel before searching.');
    return search.mutate();
  }

  const visible = useMemo(
    () => roomTypes.filter((room) => room.capacity >= minGuests).sort(SORTS[sort][1]),
    [roomTypes, minGuests, sort],
  );
  const capacities = [...new Set(roomTypes.map((room) => room.capacity))].sort((a, b) => a - b);
  const bookingPath = planner.user?.role === 'admin' ? '/admin/operations' : '/user/operations';

  return (
    <>
      <PageHero
        crumbs={[[null, 'Accommodations']]}
        title={hotel ? `Stay at ${hotel.name}` : 'Accommodations'}
        subtitle="Browse active room types and rates. Sign in to check live availability and reserve."
        image="/images/room-suite.jpg"
      />

      <div className="vh-wrap vh-booking-overlap">
        <BookingBar
          solid
          hotels={hotels}
          hotelId={hotel?._id || ''}
          onHotel={(id) => {
            setSelected(id);
            setAvailability(null);
          }}
          form={planner.form}
          onChange={change}
          onSubmit={submit}
          busy={search.isPending || hotelsQuery.isPending || query.isPending}
          label={planner.isAuthed ? 'Search' : 'Booking'}
        />
        <Message type="error">{planner.error}</Message>
        {!planner.isAuthed && (
          <p className="vh-booking-note">
            <Link to="/login" state={{ from: { pathname: '/user/operations', search: planner.bookingSearch() } }}>
              Sign in
            </Link>{' '}
            or <Link to="/register">create an account</Link> to check live availability and book.
          </p>
        )}
      </div>

      <section className="vh-section">
        <div className="vh-wrap">
          <SectionHead eyebrow="Accommodations" title={availability === null ? 'Select a room' : 'Available rooms'}>
            {hotel ? `${hotel.name} · ${hotel.city}, ${hotel.country}` : 'Select a property to see its current room types.'}
          </SectionHead>

          {availability === null && roomTypes.length > 0 && (
            <div className="vh-toolbar">
              <label className="vh-pill">
                <span>Sort by:</span>
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  {Object.entries(SORTS).map(([key, [label]]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="vh-pill">
                <span>Filter:</span>
                <select value={minGuests} onChange={(event) => setMinGuests(Number(event.target.value))}>
                  <option value={0}>All rooms</option>
                  {capacities.map((count) => (
                    <option key={count} value={count}>
                      {count}+ guests
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {search.isPending && <Loading text="Checking available rooms…" />}

          {hotelsQuery.isPending || query.isPending ? (
            <Loading />
          ) : hotelsQuery.isError || query.isError ? (
            <Message type="error">Hotel inventory could not be loaded.</Message>
          ) : !hotel ? (
            <div className="vh-empty">No active hotel properties are available.</div>
          ) : availability !== null ? (
            availability.length ? (
              <div className="vh-rooms">
                {availability.map((room) => {
                  const rate = room.quoteRate ?? room.roomType.rate;
                  return (
                    <RoomRow
                      key={room._id}
                      room={{ ...room.roomType, name: `${room.roomType.name} · Room ${room.number}`, rate }}
                      linkId={room.roomType._id}
                      photos={roomPhotos(roomTypes.find((type) => type._id === room.roomType._id) || room.roomType, roomTypes)}
                      hotel={hotel}
                      note={`${planner.nights} night${planner.nights === 1 ? '' : 's'} · estimated room total ${formatMoney(rate * planner.nights, room.roomType.currency)}`}
                    >
                      <button
                        type="button"
                        className="vh-btn"
                        onClick={() => navigate(`${bookingPath}${planner.bookingSearch()}&room=${room._id}`)}
                      >
                        Reserve <ArrowRight aria-hidden="true" />
                      </button>
                    </RoomRow>
                  );
                })}
              </div>
            ) : (
              <div className="vh-empty">No rooms match these dates and guest count. Try other dates.</div>
            )
          ) : visible.length ? (
            <div className="vh-rooms">
              {visible.map((room) => (
                <RoomRow key={room._id} room={room} photos={roomPhotos(room, roomTypes)} hotel={hotel}>
                  <button type="button" className="vh-link" onClick={submit}>
                    Check availability <ArrowRight aria-hidden="true" />
                  </button>
                </RoomRow>
              ))}
            </div>
          ) : (
            <div className="vh-empty">
              {roomTypes.length ? 'No rooms match this filter.' : 'No active room types are listed for this property.'}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
