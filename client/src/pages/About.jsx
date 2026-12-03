import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useSiteContent } from '../hooks/usePublicSite.js';
import { TeamCard } from './Team.jsx';

export default function About() {
  const query = useSiteContent('about');
  const story = query.data?.content?.[0];
  const people = useSiteContent('team');
  const members = people.data?.content || [];
  return (
    <>
      <PageHero
        crumbs={[[null, 'About']]}
        title={story?.title || 'Our story'}
        subtitle={story?.summary || 'Learn about the property and the people who run it.'}
        image={story?.image || '/images/hotel-exterior.jpg'}
      />
      <section className="vh-section">
        <div className="vh-wrap">
          {query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <Message type="error">Website content could not be loaded.</Message>
          ) : story ? (
            <div className="vh-intro">
              <Reveal className="vh-intro-copy">
                <span className="vh-eyebrow">{story.category || 'Our story'}</span>
                <h2>{story.title}</h2>
                <p>{story.body || story.summary}</p>
                <Link to="/rooms" className="vh-link">
                  Browse room rates <ArrowRight aria-hidden="true" />
                </Link>
              </Reveal>
              <Reveal className="vh-intro-media" delay={1}>
                <img src={story.image || '/images/about-1.jpg'} alt={story.title} loading="lazy" />
                <img src="/images/about-2.jpg" alt="" loading="lazy" />
              </Reveal>
            </div>
          ) : (
            <div className="vh-empty">No published about page yet. An administrator can add it under Website content.</div>
          )}
        </div>
      </section>
      <section className="vh-section vh-section--night">
        <div className="vh-wrap">
          <Reveal>
            <SectionHead eyebrow="People" title="Meet the team" />
          </Reveal>
          {people.isPending ? (
            <Loading />
          ) : members.length ? (
            <div className="vh-grid vh-grid--4">
              {members.slice(0, 4).map((person, index) => (
                <TeamCard key={person._id} person={person} delay={(index % 4) + 1} />
              ))}
            </div>
          ) : (
            <div className="vh-empty">No team profiles have been published.</div>
          )}
        </div>
      </section>
    </>
  );
}
