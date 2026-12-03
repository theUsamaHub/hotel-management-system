const backdrops = {
  login: [
    '/images/hero-hotel.jpg',
    '/images/hotel-exterior.jpg',
    '/images/interior-2.jpg',
    '/images/view-1.jpg',
  ],
  register: [
    '/images/hotel-exterior.jpg',
    '/images/about-1.jpg',
    '/images/interior-3.jpg',
    '/images/view-2.jpg',
  ],
  recovery: [
    '/images/spa-wellness.jpg',
    '/images/fine-dining.jpg',
    '/images/deluxe-room.jpg',
    '/images/concierge.jpg',
  ],
  verify: [
    '/images/concierge.jpg',
    '/images/interior-1.jpg',
    '/images/hero-hotel.jpg',
    '/images/about-2.jpg',
  ],
};

const particles = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  x: (i * 37 + 11) % 100,
  y: (i * 53 + 7) % 100,
  size: 2 + (i % 3),
  delay: -(i * 0.8),
  duration: 11 + (i % 5) * 2,
}));

export default function AuthBackdrop({ variant = 'login' }) {
  const images = backdrops[variant] || backdrops.login;

  return (
    <div className="auth-backdrop" aria-hidden="true">
      {images.map((src, i) => (
        <div
          key={src}
          className="auth-backdrop-slide"
          style={{ backgroundImage: `url(${src})`, '--i': i }}
        />
      ))}

      <div className="auth-backdrop-orb orb-a" />
      <div className="auth-backdrop-orb orb-b" />
      <div className="auth-backdrop-orb orb-c" />

      <div className="auth-backdrop-particles">
        {particles.map((p) => (
          <span
            key={p.id}
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}
      </div>

      <div className="auth-backdrop-vignette" />
      <div className="auth-backdrop-grain" />
    </div>
  );
}
