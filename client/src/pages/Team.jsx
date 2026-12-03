import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useSiteContent } from '../hooks/usePublicSite.js';

export function TeamCard({ person, delay = 0, summary = false }) {
  return (
    <Reveal delay={delay} className="vh-card" data-tilt="7">
      <Link to={`/team/${person.slug}`} className="vh-card-media vh-card-media--tall">
        <img src={person.image || '/images/avatar-1.jpg'} alt={person.title} loading="lazy" />
      </Link>
      <div className="vh-card-body">
        <span className="vh-eyebrow">{person.role || person.category}</span>
        <h3>{person.title}</h3>
        {summary && person.summary && <p>{person.summary}</p>}
        <div className="vh-card-foot">
          <Link to={`/team/${person.slug}`} className="vh-link">
            View profile <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Reveal>
  );
}

export default function Team() {
  const query = useSiteContent('team');
  const members = query.data?.content || [];
  return (
    <>
      <PageHero
        crumbs={[[null, 'Our team']]}
        title="The people behind your stay"
        subtitle="Meet the team profiles published by this hotel."
        image="/images/concierge.jpg"
      />
      <section className="vh-section">
        <div className="vh-wrap">
          {query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <Message type="error">Team profiles could not be loaded.</Message>
          ) : members.length ? (
            <div className="vh-grid vh-grid--4">
              {members.map((person, index) => (
                <TeamCard key={person._id} person={person} delay={(index % 4) + 1} summary />
              ))}
            </div>
          ) : (
            <div className="vh-empty">No team profiles have been published yet.</div>
          )}
        </div>
      </section>
    </>
  );
}
