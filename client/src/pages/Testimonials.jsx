import PageHero, { SectionHead, Stars } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { usePublicHotel, usePublicTestimonials } from '../hooks/usePublicSite.js';
import { formatDate } from '../utils/format.js';

export default function Testimonials() {
  const { hotel, hotelsQuery } = usePublicHotel();
  const query = usePublicTestimonials(hotel?._id);
  const reviews = query.data?.reviews || [];
  const summary = query.data?.summary;
  return (
    <>
      <PageHero
        crumbs={[[null, 'Reviews']]}
        title="Guest stories"
        subtitle="Only guest reviews explicitly approved for public sharing are shown."
        image="/images/view-2.jpg"
      />
      <section className="vh-section">
        <div className="vh-wrap">
          {hotelsQuery.isPending || query.isPending ? (
            <Loading />
          ) : hotelsQuery.isError || query.isError ? (
            <Message type="error">Guest feedback could not be loaded.</Message>
          ) : !hotel ? (
            <div className="vh-empty">No active hotel properties are available.</div>
          ) : (
            <>
              {summary?.count > 0 && (
                <Reveal className="vh-review-top">
                  <div className="vh-score">
                    <strong>{Number(summary.average).toFixed(1)}</strong>
                    <Stars value={summary.average} />
                  </div>
                  <SectionHead left eyebrow={hotel.name} title="What our guests remember.">
                    {summary.count} shared review{summary.count === 1 ? '' : 's'} · {Number(summary.average).toFixed(1)} / 5 average
                  </SectionHead>
                </Reveal>
              )}
              {reviews.length ? (
                <div className="vh-grid">
                  {reviews.map((review, index) => (
                    <Reveal key={review._id} delay={(index % 3) + 1} className="vh-quote" data-tilt="6">
                      <Stars value={review.rating} />
                      <blockquote>“{review.comment}”</blockquote>
                      <div className="vh-person">
                        <span className="vh-avatar">{review.name.slice(0, 1)}</span>
                        <div>
                          <strong>{review.name}</strong>
                          <span>{formatDate(review.createdAt)}</span>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="vh-empty">No guest has shared a public review for this hotel yet.</div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
