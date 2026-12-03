import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { Message } from '../components/Common.jsx';
import AuthShell from '../components/AuthShell.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ email });
      setSuccess(res?.message || 'If the account is eligible, a reset link has been sent.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell variant="recovery">
      <Link to="/login" className="auth-back"><span aria-hidden="true">←</span> Back to sign in</Link>
      <div className="auth-vip-line"><span>✦</span> VIP GUEST EXPERIENCE <span>✦</span></div>
      <div className="auth-card-intro">
        <div className="eyebrow">Forgot Password</div>
        <h2>No worries</h2>
        <p>We will send you a reset link.</p>
      </div>

      <Message type="error">{error}</Message>
      <Message type="success">{success}</Message>

      <form className="form auth-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <button className="btn auth-submit" disabled={loading}>
          {loading ? 'Sending…' : 'Send Reset Link'}
        </button>
      </form>

      <div className="auth-divider"><span>or</span></div>
      <div className="auth-alt"><Link to="/login">← Back to sign in</Link></div>
      <div className="auth-secure">Encrypted session · Your details stay private</div>
    </AuthShell>
  );
}
