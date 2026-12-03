import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Reveal } from '../components/Common.jsx';

const PHOTOS = [
  ['/images/hero-hotel.jpg', 'Poolside lodge at golden hour', 'Property'],
  ['/images/room-suite.jpg', 'Guest room with garden view', 'Rooms'],
  ['/images/fine-dining.jpg', 'Restaurant dining room', 'Dining'],
  ['/images/spa-wellness.jpg', 'Wellness and spa', 'Wellness'],
  ['/images/view-2.jpg', 'Infinity pool among the palms', 'Property'],
  ['/images/deluxe-room.jpg', 'Deluxe room', 'Rooms'],
  ['/images/interior-1.jpg', 'Lounge interior', 'Interiors'],
  ['/images/concierge.jpg', 'Concierge and lobby', 'Services'],
  ['/images/hotel-exterior.jpg', 'Arrival court at dusk', 'Property'],
  ['/images/about-1.jpg', 'Suite details', 'Rooms'],
  ['/images/interior-2.jpg', 'Open-plan living space', 'Interiors'],
  ['/images/view-1.jpg', 'Bright city-view suite', 'Rooms'],
  ['/images/interior-3.jpg', 'Quiet reading corner', 'Interiors'],
  ['/images/interior-4.jpg', 'Garden room', 'Rooms'],
  ['/images/about-2.jpg', 'Terrace view', 'Property'],
];
const FILTERS = ['All', ...new Set(PHOTOS.map(([, , tag]) => tag))];

export default function Gallery() {
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(-1);
  const photos = PHOTOS.filter(([, , tag]) => filter === 'All' || tag === filter);

  const step = useCallback((delta) => setOpen((index) => (index + delta + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(-1);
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
  }, [open, step]);

  return (
    <>
      <PageHero crumbs={[[null, 'Gallery']]} title="A glimpse inside." subtitle="Rooms, dining, wellness and the quiet corners in between." image="/images/view-2.jpg" />
      <section className="vh-section">
        <div className="vh-wrap">
          <SectionHead eyebrow="Gallery" title="Moments of calm" />
          <div className="vh-tabs" role="tablist" aria-label="Filter photos">
            {FILTERS.map((name) => (
              <button key={name} type="button" role="tab" className="vh-tab" aria-selected={filter === name} onClick={() => setFilter(name)}>
                {name}
              </button>
            ))}
          </div>
          <div className="vh-masonry">
            {photos.map(([src, alt, tag], index) => (
              <Reveal key={src} className="vh-shot" data-tilt="5">
                <button type="button" onClick={() => setOpen(index)} aria-label={`Open photo: ${alt}`}>
                  <img src={src} alt={alt} loading="lazy" />
                  <span>
                    <small>{tag}</small>
                    {alt}
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {open >= 0 && photos[open] && (
        <div className="vh-lightbox" role="dialog" aria-modal="true" aria-label={photos[open][1]} onClick={() => setOpen(-1)}>
          <figure onClick={(event) => event.stopPropagation()}>
            <img src={photos[open][0]} alt={photos[open][1]} />
            <figcaption>
              <span className="vh-eyebrow">{photos[open][2]}</span> {photos[open][1]}
              <small>
                {open + 1} / {photos.length}
              </small>
            </figcaption>
          </figure>
          <button type="button" className="vh-lb-btn vh-lb-close" onClick={() => setOpen(-1)} aria-label="Close" autoFocus>
            <X aria-hidden="true" />
          </button>
          <button type="button" className="vh-lb-btn vh-lb-prev" onClick={(event) => { event.stopPropagation(); step(-1); }} aria-label="Previous photo">
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" className="vh-lb-btn vh-lb-next" onClick={(event) => { event.stopPropagation(); step(1); }} aria-label="Next photo">
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
