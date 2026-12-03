import { useEffect, useState } from 'react';

// Shots of the hotel, each with its own slow camera move.
const SHOTS = [
  ['/images/hero-hotel.jpg', 'pan-left'],
  ['/images/view-2.jpg', 'zoom-in'],
  ['/images/room-suite.jpg', 'pan-right'],
  ['/images/fine-dining.jpg', 'zoom-out'],
  ['/images/spa-wellness.jpg', 'pan-up'],
  ['/images/hotel-exterior.jpg', 'zoom-in'],
];
const SHOT_MS = 5200;
const FILM = '/videos/hotel-film.mp4';

/**
 * Background "film" for the brand band. If the hotel adds its own footage at
 * client/public/videos/hotel-film.mp4 it plays that; otherwise it runs a
 * cinematic sequence of the hotel's photos (slow camera moves + crossfades).
 */
export default function HotelFilm() {
  const [hasFilm, setHasFilm] = useState(false);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch(FILM, { method: 'HEAD' })
      .then((res) => {
        if (alive && res.ok && (res.headers.get('content-type') || '').startsWith('video')) setHasFilm(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (hasFilm || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setShot((index) => (index + 1) % SHOTS.length), SHOT_MS);
    return () => clearInterval(timer);
  }, [hasFilm]);

  if (hasFilm) {
    return (
      <div className="vh-film" aria-hidden="true">
        <video autoPlay muted loop playsInline poster="/images/view-2.jpg">
          <source src={FILM} type="video/mp4" />
        </video>
        <span className="vh-film-grain" />
      </div>
    );
  }

  return (
    <div className="vh-film" aria-hidden="true">
      {SHOTS.map(([src, move], index) => (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          className={`vh-film-shot vh-move-${move}${index === shot ? ' is-on' : ''}`}
        />
      ))}
      <span className="vh-film-grain" />
      <span className="vh-film-bars" />
      <div className="vh-film-progress">
        {SHOTS.map(([src], index) => (
          <i key={src} className={index === shot ? 'is-on' : index < shot ? 'is-done' : ''} style={{ '--d': `${SHOT_MS}ms` }} />
        ))}
      </div>
    </div>
  );
}
