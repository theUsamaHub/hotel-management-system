import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { Reveal } from '../components/Common.jsx';
import { usePublicHotel } from '../hooks/usePublicSite.js';

const privacy = (hotel) => [
  [
    'What we collect',
    'When you create an account we store your name, email address and a securely hashed password. When you plan a stay we keep your guest profile (name, email, phone and preferences), reservations, stay records, service requests, maintenance reports, bills, recorded payments, invoices and any feedback you choose to leave.',
  ],
  [
    'Why we use it',
    'Your details are used to confirm and manage reservations, run check-in and checkout, deliver the services you request, produce accurate bills and invoices, and improve our service through feedback. We do not sell your data or use it for advertising.',
  ],
  [
    'Who can see it',
    'Your bookings, bills and requests are visible only to you and to authorised hotel staff whose role needs them — for example reception for check-in or housekeeping for cleaning tasks. Access is controlled by role and every sensitive action is recorded in an audit log.',
  ],
  [
    'How it is protected',
    'Passwords are hashed with bcrypt and never stored in plain text. Sign-in uses secure, HTTP-only session cookies, and you can review and sign out of other devices from your account at any time.',
  ],
  [
    'Cookies & storage',
    'We only use essential storage: the session cookies that keep you signed in, and a few display preferences (such as light or dark theme) kept in your own browser. There are no advertising or third-party tracking cookies.',
  ],
  [
    'Your choices & rights',
    `You can view and update your profile, change your password or email, and manage signed-in sessions from My account. To request a copy of your data or its deletion, contact ${hotel?.name || 'the hotel'}${hotel?.email ? ` at ${hotel.email}` : ''} — we will respond in line with applicable data-protection law such as the GDPR.`,
  ],
  [
    'Payments',
    'This website does not take card payments. Payments are made at the hotel and recorded by our staff, so no card details are entered or stored here.',
  ],
];

const terms = (hotel) => [
  [
    'Reservations',
    'A reservation submitted online is a request until the hotel team confirms it. You can follow its status from My account, where your confirmation details are kept.',
  ],
  [
    'Rates & taxes',
    'Room rates shown on this website are per night. Taxes, the final total and the cancellation window are set by the hotel and are shown — and saved with your reservation — before you confirm.',
  ],
  [
    'Changes & cancellation',
    'You can modify or cancel an eligible booking from your account until the self-service deadline in your saved booking terms. After that, please contact reception.',
  ],
  [
    'Check-in & checkout',
    'Check-in and checkout times are part of your saved booking terms. Reception records arrival, key handling and departure, and issues your final invoice at checkout.',
  ],
  [
    'Services & charges',
    'Services requested during your stay (for example room service, laundry or transport) are added to your bill when completed, at the price listed in the hotel catalogue.',
  ],
  [
    'Contact',
    `Questions about these terms can be sent to ${hotel?.name || 'the hotel'} through the contact page${hotel?.email ? ` or by email to ${hotel.email}` : ''}.`,
  ],
];

export default function Policy({ kind = 'privacy' }) {
  const { hotel } = usePublicHotel();
  const isPrivacy = kind === 'privacy';
  const sections = (isPrivacy ? privacy : terms)(hotel);
  return (
    <>
      <PageHero
        crumbs={[[null, isPrivacy ? 'Privacy policy' : 'Booking terms']]}
        title={isPrivacy ? 'Your privacy, respected.' : 'Clear terms, no surprises.'}
        subtitle={
          isPrivacy
            ? 'How we collect, use and protect your personal information.'
            : 'The essentials of booking and staying with us.'
        }
        image={isPrivacy ? '/images/interior-3.jpg' : '/images/interior-2.jpg'}
      />
      <section className="vh-section">
        <div className="vh-wrap vh-policy">
          <aside className="vh-policy-nav" aria-label="On this page">
            <span className="vh-eyebrow">On this page</span>
            {sections.map(([title], index) => (
              <a key={title} href={`#policy-${index}`}>
                <span>{String(index + 1).padStart(2, '0')}</span> {title}
              </a>
            ))}
          </aside>
          <div className="vh-policy-body">
            {sections.map(([title, text], index) => (
              <Reveal key={title} id={`policy-${index}`} className="vh-policy-item">
                <span className="vh-eyebrow">{String(index + 1).padStart(2, '0')}</span>
                <h2>{title}</h2>
                <p>{text}</p>
              </Reveal>
            ))}
            <div className="vh-policy-foot">
              <Link className="vh-link" to={isPrivacy ? '/terms' : '/privacy'}>
                {isPrivacy ? 'Read the booking terms' : 'Read the privacy policy'} <ArrowRight aria-hidden="true" />
              </Link>
              <Link className="vh-link" to="/contact">
                Contact the hotel <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
