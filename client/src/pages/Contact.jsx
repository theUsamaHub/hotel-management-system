import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, Mail, MapPin, Phone, Building2 } from 'lucide-react';
import PageHero, { SectionHead } from '../components/PageHero.jsx';
import { Message, Reveal } from '../components/Common.jsx';
import { usePublicHotels } from '../hooks/usePublicSite.js';
import { publicApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';

const EMPTY = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const hotelsQuery = usePublicHotels();
  const hotels = hotelsQuery.data?.hotels || [];
  const [hotelId, setHotelId] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const hotel = hotels.find((item) => item._id === hotelId) || hotels[0];
  const send = useMutation({
    mutationFn: () => publicApi.inquiry({ ...form, ...(hotel?._id ? { hotel: hotel._id } : {}) }),
    onSuccess: () => {
      setSent(true);
      setError('');
      setForm(EMPTY);
    },
    onError: (reason) => setError(getErrorMessage(reason, 'Your message could not be sent. Please try again.')),
  });
  const submit = (event) => {
    event.preventDefault();
    setSent(false);
    setError('');
    send.mutate();
  };
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }) });

  return (
    <>
      <PageHero
        crumbs={[[null, 'Contacts']]}
        title="Get in touch"
        subtitle="Send a message to the property team. Your inquiry is saved for follow-up."
        image="/images/hotel-exterior.jpg"
      />
      <section className="vh-section">
        <div className="vh-wrap vh-split">
          <Reveal>
            <SectionHead left eyebrow="Contacts" title={hotel?.name || 'The hotel'} />
            <div className="vh-contact-list">
              <div>
                <Building2 aria-hidden="true" />
                <div>
                  <strong>Property</strong>
                  <span>{hotelsQuery.isPending ? 'Loading…' : hotel ? `${hotel.name}\n${hotel.address}` : 'No active hotel is listed.'}</span>
                </div>
              </div>
              <div>
                <MapPin aria-hidden="true" />
                <div>
                  <strong>Location</strong>
                  <span>{hotel ? `${hotel.city}, ${hotel.country}` : 'Location not listed'}</span>
                </div>
              </div>
              <div>
                <Phone aria-hidden="true" />
                <div>
                  <strong>Call</strong>
                  {hotel?.phone ? <a href={`tel:${hotel.phone}`}>{hotel.phone}</a> : <span>Phone number not listed</span>}
                </div>
              </div>
              <div>
                <Mail aria-hidden="true" />
                <div>
                  <strong>Email</strong>
                  {hotel?.email ? <a href={`mailto:${hotel.email}`}>{hotel.email}</a> : <span>Email not listed</span>}
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={1}>
            <form className="vh-form" onSubmit={submit} aria-label="Contact the hotel">
              {hotels.length > 1 && (
                <label className="vh-field">
                  <span>Hotel</span>
                  <select value={hotel?._id || ''} onChange={(event) => setHotelId(event.target.value)}>
                    {hotels.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name} · {item.city}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="vh-form-row">
                <label className="vh-field">
                  <span>Your name</span>
                  <input minLength="2" maxLength="80" autoComplete="name" required {...field('name')} />
                </label>
                <label className="vh-field">
                  <span>Email address</span>
                  <input type="email" maxLength="254" autoComplete="email" required {...field('email')} />
                </label>
              </div>
              <label className="vh-field">
                <span>Subject</span>
                <input maxLength="120" required {...field('subject')} />
              </label>
              <label className="vh-field">
                <span>Message</span>
                <textarea rows="6" maxLength="4000" required {...field('message')} />
              </label>
              <div className="vh-form-foot">
                <span className="vh-muted" style={{ fontSize: 13 }}>We usually reply within one business day.</span>
                <button className="vh-btn" type="submit" disabled={send.isPending || hotelsQuery.isPending}>
                  {send.isPending ? 'Sending…' : 'Send message'} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </form>
            {sent && <Message type="success">Thank you. Your message has been sent to the hotel team.</Message>}
            <Message type="error">{error}</Message>
          </Reveal>
        </div>
      </section>
    </>
  );
}
