import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useSiteContent } from '../hooks/usePublicSite.js';
import { formatDate } from '../utils/format.js';

export default function News() {
  const query = useSiteContent('news');
  const posts = query.data?.content || [];
  return (
    <>
      <PageHero crumbs={[[null, 'Journal']]} title="Stories from the hotel" subtitle="News and articles published by the hotel team." image="/images/blog-1.jpg" />
      <section className="vh-section">
        <div className="vh-wrap">
          {query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <Message type="error">News could not be loaded.</Message>
          ) : posts.length ? (
            <div className="vh-grid">
              {posts.map((post, index) => (
                <Reveal key={post._id} delay={(index % 3) + 1} className="vh-card" data-tilt="7">
                  <Link to={`/news/${post.slug}`} className="vh-card-media">
                    <img src={post.image || '/images/blog-1.jpg'} alt={post.title} loading="lazy" />
                  </Link>
                  <div className="vh-card-body">
                    <div className="vh-card-meta">
                      <span>{post.category || 'Hotel news'}</span>
                      <span>{formatDate(post.publishedAt)}</span>
                    </div>
                    <h3>{post.title}</h3>
                    <p>{post.summary}</p>
                    <div className="vh-card-foot">
                      <Link to={`/news/${post.slug}`} className="vh-link">
                        Read article <ArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="vh-empty">No news articles have been published.</div>
          )}
        </div>
      </section>
    </>
  );
}
