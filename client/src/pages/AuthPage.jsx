import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { usePublicHotel } from '../hooks/usePublicSite.js';
import ThemeToggle from '../components/ThemeToggle.jsx';
import '../auth-valora.css';

// Every role lands on its own dashboard inside the workspace.
const roleHome = (user) => (user?.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');

function Field({ id, label, icon: Icon, type = 'text', value, onChange, trailing, ...props }) {
  return (
    <label className="va-field" htmlFor={id}>
      <span className="va-field-label">{label}</span>
      <span className="va-field-row">
        <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder=" " {...props} />
        {trailing || <Icon aria-hidden="true" />}
      </span>
      <span className="va-field-line" aria-hidden="true" />
    </label>
  );
}

function PasswordField({ id, label, value, onChange, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <Field
      id={id}
      label={label}
      icon={Lock}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      trailing={
        <button
          type="button"
          className="va-eye"
          onClick={() => setShow((current) => !current)}
          aria-label={show ? 'Hide password' : 'Show password'}
          title={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      }
      {...props}
    />
  );
}

/**
 * Sign in and Create account share one card. Switching between them sweeps
 * the diagonal brand panel across the card (it covers everything at the
 * midpoint, then settles on the other side) and keeps the URL in sync.
 */
export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { hotel } = usePublicHotel();
  const mode = location.pathname === '/register' ? 'signup' : 'signin';
  const [anim, setAnim] = useState('');
  const brand = hotel?.name || 'Luxury Star Hotel';

  const [signin, setSignin] = useState({ email: '', password: '' });
  const [signup, setSignup] = useState({ name: '', email: '', password: '' });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function switchTo(next) {
    if (next === mode) return;
    setError('');
    setSuccess('');
    setAnim(next === 'signup' ? 'to-signup' : 'to-signin');
    // Keep `from` so the guest still lands where they were heading.
    navigate(next === 'signup' ? '/register' : '/login', { replace: true, state: location.state });
  }

  async function submitSignin(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(signin);
      const from = location.state?.from;
      navigate(from ? `${from.pathname || roleHome(user)}${from.search || ''}` : roleHome(user), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setLoading(false);
    }
  }

  async function submitSignup(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!consent) {
      setError('Please accept the booking terms and privacy policy to create an account.');
      return;
    }
    if (signup.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const result = await register(signup);
      setSuccess(result?.message || 'Account created. Taking you to your account…');
      const from = location.state?.from;
      setTimeout(() => navigate(from ? `${from.pathname || '/user/dashboard'}${from.search || ''}` : '/user/dashboard', { replace: true }), 600);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to create account.'));
    } finally {
      setLoading(false);
    }
  }

  const strength = [
    signup.password.length >= 8,
    /[A-Z]/.test(signup.password),
    /\d/.test(signup.password),
    /[^A-Za-z0-9]/.test(signup.password),
  ].filter(Boolean).length;

  const status = (
    <div className="va-status" aria-live="polite">
      {error && <p className="va-alert va-alert--error">{error}</p>}
      {success && <p className="va-alert va-alert--success">{success}</p>}
    </div>
  );

  return (
    <div className="va">
      <div className="va-bg" aria-hidden="true">
        <img src="/images/hero-hotel.jpg" alt="" />
      </div>

      <header className="va-top">
        <Link to="/" className="va-back">
          <ArrowLeft aria-hidden="true" /> <span>Back to website</span>
        </Link>
        <Link to="/" className="va-logo">
          <img src="/logo.svg" alt="" />
          {brand}
        </Link>
        <ThemeToggle className="va-theme" />
      </header>

      <main className="va-stage">
        <div className="va-intro">
          <span className="va-eyebrow">Member access</span>
          <h1>
            Sign in &amp; <em>stay a while.</em>
          </h1>
        </div>

        <section className="va-card" data-mode={mode} data-anim={anim} aria-label={mode === 'signin' ? 'Sign in' : 'Create account'}>
          {/* ------------------------------------------------ sign in */}
          <form className="va-form va-form--signin" onSubmit={submitSignin} inert={mode !== 'signin'} aria-hidden={mode !== 'signin'}>
            <h2 className="va-title">Sign in</h2>
            <Field
              id="signin-email"
              label="Email address"
              icon={Mail}
              type="email"
              autoComplete="email"
              required
              value={signin.email}
              onChange={(value) => setSignin({ ...signin, email: value })}
            />
            <PasswordField
              id="signin-password"
              label="Password"
              autoComplete="current-password"
              required
              value={signin.password}
              onChange={(value) => setSignin({ ...signin, password: value })}
            />
            <div className="va-row">
              <span className="va-muted">Secure, encrypted session</span>
              <Link to="/forgot-password" className="va-link">
                Forgot password?
              </Link>
            </div>
            {mode === 'signin' && status}
            <button className="va-submit" type="submit" disabled={loading}>
              {loading && mode === 'signin' ? 'Signing in…' : 'Sign in'} <ArrowRight aria-hidden="true" />
            </button>
            <p className="va-switch">
              New to {brand}?{' '}
              <button type="button" onClick={() => switchTo('signup')}>
                Create an account
              </button>
            </p>
          </form>

          {/* ------------------------------------------------ sign up */}
          <form className="va-form va-form--signup" onSubmit={submitSignup} inert={mode !== 'signup'} aria-hidden={mode !== 'signup'}>
            <h2 className="va-title">Create account</h2>
            <Field
              id="signup-name"
              label="Full name"
              icon={User}
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={signup.name}
              onChange={(value) => setSignup({ ...signup, name: value })}
            />
            <Field
              id="signup-email"
              label="Email address"
              icon={Mail}
              type="email"
              autoComplete="email"
              required
              value={signup.email}
              onChange={(value) => setSignup({ ...signup, email: value })}
            />
            <PasswordField
              id="signup-password"
              label="Password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={signup.password}
              onChange={(value) => setSignup({ ...signup, password: value })}
            />
            <div className="va-strength" data-level={signup.password ? strength : 0}>
              <span />
              <span />
              <span />
              <span />
              <small>{signup.password ? ['Weak', 'Weak', 'Fair', 'Good', 'Excellent'][strength] : 'Use 8 characters or more.'}</small>
            </div>
            <label className="va-consent">
              <input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              <span>
                I agree to the <Link to="/terms">booking terms</Link> and consent to my details being processed as described
                in the <Link to="/privacy">privacy policy</Link>.
              </span>
            </label>
            {mode === 'signup' && status}
            <button className="va-submit" type="submit" disabled={loading}>
              {loading && mode === 'signup' ? 'Creating account…' : 'Create account'} <ArrowRight aria-hidden="true" />
            </button>
            <p className="va-switch">
              Already a guest?{' '}
              <button type="button" onClick={() => switchTo('signin')}>
                Sign in
              </button>
            </p>
          </form>

          {/* ------------------------------------------------ sweeping brand panel */}
          <div className="va-overlay">
            <div className="va-overlay-glow" aria-hidden="true" />
            <div className="va-copy va-copy--signin" inert={mode !== 'signin'}>
              <span className="va-eyebrow">{brand}</span>
              <h3>
                Welcome <em>back.</em>
              </h3>
              <p>Your reservations, services and invoices are exactly where you left them.</p>
              <button type="button" className="va-ghost" onClick={() => switchTo('signup')}>
                Create account <ArrowRight aria-hidden="true" />
              </button>
            </div>
            <div className="va-copy va-copy--signup" inert={mode !== 'signup'}>
              <span className="va-eyebrow">{brand}</span>
              <h3>
                Start your <em>next stay.</em>
              </h3>
              <p>One account for every booking, every request and every invoice — on any device.</p>
              <button type="button" className="va-ghost" onClick={() => switchTo('signin')}>
                <ArrowLeft aria-hidden="true" /> Sign in
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
