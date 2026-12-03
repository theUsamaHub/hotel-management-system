import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { serviceImage } from '../components/site/media.js';
import { usePublicHotel, usePublicServices } from '../hooks/usePublicSite.js';
import { formatMoney } from '../utils/format.js';

export default function ServiceDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { hotel, hotelsQuery } = usePublicHotel(params.get('hotel') || '');
  const query = usePublicServices(hotel?._id);
  const { user, isAuthed } = useAuth();
  const services = query.data?.services || [];
  const index = services.findIndex((item) => item._id === id);
  const service = services[index];

  if (hotelsQuery.isPending || query.isPending) return <><div className="vh-detail-title" /><Loading /></>;
  if (query.isError || !service) {
    return (
      <>
        <PageHero crumbs={[['/services', 'Services'], [null, 'Unavailable']]} title="Service unavailable" image="/images/concierge.jpg" />
        <section className="vh-section vh-section--tight">
          <div className="vh-wrap vh-center">
            <Message type="error">This service is not active or could not be loaded.</Message>
            <Link to="/services" className="vh-btn">Back to services <ArrowRight aria-hidden="true" /></Link>
          </div>
        </section>
      </>
    );
  }
  const requestPath = user?.role === 'admin' ? '/admin/operations?tab=services' : '/user/operations?tab=services';
  const image = serviceImage(service, index);
  return (
    <>
      <PageHero crumbs={[['/services', 'Services'], [null, service.name]]} title={service.name} subtitle={hotel?.name} image={image} />
      <section className="vh-section">
        <div className="vh-wrap vh-split">
          <Reveal className="vh-prose" style={{ justifyItems: 'start', textAlign: 'left' }}>
            <span className="vh-eyebrow">Guest service</span>
            <h2>{service.name}</h2>
            <p>{service.description || 'Contact the hotel team for service details.'}</p>
          </Reveal>
          <Reveal delay={1} className="vh-aside-card">
            <span className="vh-eyebrow">Listed service price</span>
            <div className="vh-price">
              {formatMoney(service.unitPrice, service.currency)}
              <small>/ unit</small>
            </div>
            <p className="vh-muted">Completed services are added to your stay bill by the hotel team.</p>
            <Link
              to={isAuthed ? requestPath : '/login'}
              state={!isAuthed ? { from: { pathname: '/user/operations', search: '?tab=services' } } : undefined}
              className="vh-btn"
            >
              Request this service <ArrowRight aria-hidden="true" />
            </Link>
            <Link to="/services" className="vh-link">All services</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
