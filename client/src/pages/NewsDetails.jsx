import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useSiteContent } from '../hooks/usePublicSite.js';
import { formatDate } from '../utils/format.js';

export default function NewsDetails() {
  const { id } = useParams();
  const query = useSiteContent('news', id);
  const post = query.data?.content?.[0];
  if (query.isPending) return <><div className="vh-detail-title" /><Loading /></>;
  if (query.isError || !post) {
    return (
      <>
        <PageHero crumbs={[['/news', 'Journal'], [null, 'Unavailable']]} title="Article unavailable" image="/images/blog-1.jpg" />
        <section className="vh-section vh-section--tight">
          <div className="vh-wrap vh-center">
            <Message type="error">This article is not published or could not be loaded.</Message>
            <Link to="/news" className="vh-btn">Back to the journal <ArrowRight aria-hidden="true" /></Link>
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
          <Link to="/news">Journal</Link>
        </nav>
        <span className="vh-eyebrow">
          {post.category || 'Hotel news'}
          {post.publishedAt ? ` · ${formatDate(post.publishedAt)}` : ''}
        </span>
        <h1 style={{ fontSize: 'clamp(38px, 6vw, 76px)', maxWidth: '18ch' }}>{post.title}</h1>
        {post.summary && <p>{post.summary}</p>}
      </div>
      <section className="vh-section" style={{ paddingTop: 20 }}>
        <Reveal className="vh-wrap vh-article">
          <img src={post.image || '/images/blog-1.jpg'} alt={post.title} />
          <p>{post.body || post.summary}</p>
          <Link to="/news" className="vh-link" style={{ justifySelf: 'start' }}>
            <ArrowLeft aria-hidden="true" /> All articles
          </Link>
        </Reveal>
      </section>
    </>
  );
}
