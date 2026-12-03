import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Loading, Message, Reveal } from '../components/Common.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { serviceImage } from '../components/site/media.js';
import { usePublicHotel, usePublicServices } from '../hooks/usePublicSite.js';
import { formatMoney } from '../utils/format.js';

export default function Services() {
  const [selected, setSelected] = useState('');
  const { hotels, hotel, hotelsQuery } = usePublicHotel(selected);
  const query = usePublicServices(hotel?._id);
  const { user, isAuthed } = useAuth();
  const servicePath = user?.role === 'admin' ? '/admin/operations?tab=services' : '/user/operations?tab=services';
  const services = query.data?.services || [];
  return (
    <>
      <PageHero
        crumbs={[[null, 'Services']]}
        title="We have everything you need."
        subtitle={`Services and listed prices come from ${hotel?.name || 'the hotel'}'s active service catalog.`}
        image="/images/spa-wellness.jpg"
      />
      <section className="vh-section">
        <div className="vh-wrap">
          <SectionHead eyebrow="Guest services" title={hotel ? `At ${hotel.name}` : 'Guest services'} />
          {hotels.length > 1 && (
            <div className="vh-toolbar">
              <label className="vh-pill">
                <span>Hotel:</span>
                <select value={hotel?._id || ''} onChange={(event) => setSelected(event.target.value)}>
                  {hotels.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name} · {item.city}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {hotelsQuery.isPending || query.isPending ? (
            <Loading />
          ) : hotelsQuery.isError || query.isError ? (
            <Message type="error">The service catalog could not be loaded.</Message>
          ) : !hotel ? (
            <div className="vh-empty">No active hotel properties are available.</div>
          ) : services.length ? (
            <div className="vh-grid">
              {services.map((service, index) => (
                <Reveal key={service._id} delay={(index % 3) + 1} className="vh-card" data-tilt="7">
                  <Link to={`/services/${service._id}?hotel=${hotel._id}`} className="vh-card-media vh-card-media--tall">
                    <img src={serviceImage(service, index)} alt="" loading="lazy" />
                  </Link>
                  <div className="vh-card-body">
                    <h3>{service.name}</h3>
                    <p>{service.description}</p>
                    <div className="vh-card-foot">
                      <span className="vh-price">
                        {formatMoney(service.unitPrice, service.currency)}
                        <small>/ unit</small>
                      </span>
                      <Link to={`/services/${service._id}?hotel=${hotel._id}`} className="vh-link">
                        Details <ArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="vh-empty">No active services have been added to this hotel's catalog.</div>
          )}
        </div>
      </section>
      <section className="vh-band">
        <img src="/images/concierge.jpg" alt="" />
        <Reveal className="vh-wrap vh-band-inner">
          <span className="vh-eyebrow">Need assistance?</span>
          <h2>At your service.</h2>
          <p>Request any listed service from your guest account during your stay — the team will take it from there.</p>
          <Link
            to={isAuthed ? servicePath : '/login'}
            state={!isAuthed ? { from: { pathname: '/user/operations', search: '?tab=services' } } : undefined}
            className="vh-btn"
          >
            Request a service <ArrowRight aria-hidden="true" />
          </Link>
        </Reveal>
      </section>
    </>
  );
}
