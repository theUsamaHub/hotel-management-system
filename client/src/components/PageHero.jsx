import { Link } from 'react-router-dom';

/**
 * Full-bleed image hero used by every public page.
 * `crumbs` is an optional list of [to, label] pairs shown above the title.
 */
export default function PageHero({
  eyebrow,
  title,
  subtitle,
  image = '/images/hero-hotel.jpg',
  crumbs,
  full = false,
  children,
}) {
  return (
    <section className={`vh-hero${full ? ' vh-hero--full' : ''}`}>
      <div className="vh-hero-media">
        <img src={image} alt="" fetchPriority="high" />
      </div>
      <div className="vh-wrap vh-hero-inner">
        {crumbs?.length ? (
          <nav className="vh-crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            {crumbs.map(([to, label]) => (
              <span key={label} style={{ display: 'contents' }}>
                <span aria-hidden="true">/</span>
                {to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}
              </span>
            ))}
          </nav>
        ) : (
          eyebrow && <span className="vh-eyebrow">{eyebrow}</span>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="vh-hero-sub">{subtitle}</p>}
        {children && <div className="vh-hero-foot">{children}</div>}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, children, left = false }) {
  return (
    <div className={`vh-head${left ? ' vh-head--left' : ''}`}>
      {eyebrow && <span className="vh-eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Stars({ value = 0 }) {
  const rounded = Math.round(value);
  return (
    <span className="vh-stars" aria-label={`${rounded} out of 5 stars`}>
      {'★'.repeat(rounded)}
      {'☆'.repeat(5 - rounded)}
    </span>
  );
}
