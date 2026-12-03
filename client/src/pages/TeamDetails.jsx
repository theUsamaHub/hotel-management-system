import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useSiteContent } from '../hooks/usePublicSite.js';

export default function TeamDetails() {
  const { id } = useParams();
  const query = useSiteContent('team', id);
  const person = query.data?.content?.[0];
  if (query.isPending) return <><div className="vh-detail-title" /><Loading /></>;
  if (query.isError || !person) {
    return (
      <>
        <PageHero crumbs={[['/team', 'Our team'], [null, 'Unavailable']]} title="Profile unavailable" image="/images/concierge.jpg" />
        <section className="vh-section vh-section--tight">
          <div className="vh-wrap vh-center">
            <Message type="error">This team profile is not published or could not be loaded.</Message>
            <Link to="/team" className="vh-btn">Back to the team <ArrowRight aria-hidden="true" /></Link>
          </div>
        </section>
      </>
    );
  }
  return (
    <>
      <div className="vh-wrap vh-detail-title">
        <nav className="vh-crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/team">Our team</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{person.title}</span>
        </nav>
        <h1>{person.title}</h1>
        <p>{person.role || person.category}</p>
      </div>
      <section className="vh-section" style={{ paddingTop: 20 }}>
        <div className="vh-wrap vh-split">
          <Reveal>
            <img src={person.image || '/images/avatar-1.jpg'} alt={person.title} style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover' }} />
          </Reveal>
          <Reveal delay={1} className="vh-prose" style={{ justifyItems: 'start', textAlign: 'left', alignSelf: 'center' }}>
            <span className="vh-eyebrow">{person.category || 'Our team'}</span>
            <h2>{person.summary || person.role || person.title}</h2>
            <p>{person.body || person.summary}</p>
            <Link to="/team" className="vh-link">
              <ArrowLeft aria-hidden="true" /> All team profiles
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
