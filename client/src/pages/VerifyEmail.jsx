import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { Message } from '../components/Common.jsx';
import AuthShell from '../components/AuthShell.jsx';

export default function VerifyEmail() {
  const [sp] = useSearchParams();
  const linkToken = sp.get('token') || new URLSearchParams(window.location.hash.slice(1)).get('token') || '';
  const [token, setToken] = useState(linkToken);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!linkToken) return;
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      setError(''); setSuccess(''); setLoading(true);
      try {
        const res = await authApi.verifyEmail({ token: linkToken });
        if (!cancelled) setSuccess(res?.message || 'Email verified successfully.');
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Unable to verify email.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [linkToken]);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return;
    setError(''); setSuccess(''); setLoading(true);
    try {
      const res = await authApi.verifyEmail({ token });
      setSuccess(res?.message || 'Email verified successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to verify email.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell variant="verify">
      <Link to="/login" className="auth-back"><span aria-hidden="true">←</span> Back to sign in</Link>
      <div className="auth-vip-line"><span>✦</span> VIP GUEST EXPERIENCE <span>✦</span></div>
      <div className="auth-card-intro">
        <div className="eyebrow">Verify Email</div>
        <h2>Confirm it is you</h2>
        <p>Enter the token from your email.</p>
      </div>

      <Message type="error">{error}</Message>
      <Message type="success">{success}</Message>

      <form className="form auth-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="token">Verification token</label>
          <input
            id="token"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste verification token"
          />
        </div>
        <button className="btn auth-submit" disabled={loading}>
          {loading ? 'Verifying…' : 'Verify Email'}
        </button>
      </form>

      <div className="auth-divider"><span>or</span></div>
      <div className="auth-alt"><Link to="/login">← Back to sign in</Link></div>
      <div className="auth-secure">Encrypted session · Your details stay private</div>
    </AuthShell>
  );
}
