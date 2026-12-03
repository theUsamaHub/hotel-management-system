import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useSiteContent } from '../hooks/usePublicSite.js';

export default function FAQ() {
  const query = useSiteContent('faq');
  const items = query.data?.content || [];
  const [open, setOpen] = useState(0);
  return (
    <>
      <PageHero crumbs={[[null, 'FAQ']]} title="Before you arrive" subtitle="Answers published by the hotel team." image="/images/interior-1.jpg" />
      <section className="vh-section">
        <div className="vh-wrap" style={{ maxWidth: 960 }}>
          <SectionHead eyebrow="Help center" title="Frequently asked questions" />
          {query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <Message type="error">FAQs could not be loaded.</Message>
          ) : items.length ? (
            <div className="vh-faq">
              {items.map((item, index) => (
                <Reveal key={item._id} className={`vh-faq-item${open === index ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="vh-faq-q"
                    aria-expanded={open === index}
                    onClick={() => setOpen(open === index ? null : index)}
                  >
                    <span>{item.title}</span>
                    <span aria-hidden="true">+</span>
                  </button>
                  {open === index && <div className="vh-faq-a">{item.body || item.summary}</div>}
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="vh-empty">No FAQs have been published yet.</div>
          )}
          <div className="vh-center" style={{ marginTop: 56, display: 'grid', gap: 16, justifyItems: 'center' }}>
            <h3 style={{ fontStyle: 'italic', fontSize: 32 }}>Still have a question?</h3>
            <p className="vh-muted">Send a message to the hotel team.</p>
            <Link to="/contact" className="vh-btn">
              Contact us <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
