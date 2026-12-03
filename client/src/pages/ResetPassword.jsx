import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { Message } from '../components/Common.jsx';
import AuthShell from '../components/AuthShell.jsx';

export default function ResetPassword() {
  const [sp] = useSearchParams();
  const [token, setToken] = useState(
    () => sp.get('token') || new URLSearchParams(window.location.hash.slice(1)).get('token') || '',
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    setLoading(true);
    try {
      const res = await authApi.resetPassword({ token, password });
      setSuccess(res?.message || 'Password reset. Sign in with your new password.');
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
        <div className="eyebrow">Reset Password</div>
        <h2>Almost there</h2>
        <p>Set your new password below.</p>
      </div>

      <Message type="error">{error}</Message>
      <Message type="success">{success}</Message>

      <form className="form auth-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="token">Reset token</label>
          <input
            id="token"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste reset token"
          />
        </div>
        <div className="field">
          <label htmlFor="password">New password</label>
          <div className="password-field">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? '◌' : '◉'}
            </button>
          </div>
        </div>
        <button className="btn auth-submit" disabled={loading}>
          {loading ? 'Resetting…' : 'Reset Password'}
        </button>
      </form>

      <div className="auth-alt" style={{ marginTop: '1rem' }}><Link to="/login">← Back to sign in</Link></div>
      <div className="auth-secure">Encrypted session · Your details stay private</div>
    </AuthShell>
  );
}
