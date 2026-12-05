import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AdminLoginPage() {
  const { login, logout, idleExpired } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      if (user.role !== 'admin') {
        await logout();
        setError('This portal is restricted to Administrator accounts. Please use Student/Partner Login.');
        return;
      }
      showToast(`Welcome, Administrator ${user.name}`);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Administrator authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section" style={{ maxWidth: 480 }}>
      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'var(--color-gold-light)',
              color: '#92400E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="badge badge-gold">Restricted Access</span>
            <h2 style={{ fontSize: '1.35rem', marginTop: '0.2rem' }}>Administrator Sign In</h2>
          </div>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Sign in to moderate submissions, manage opportunities, run automated source syncs, and view platform insights.
        </p>

        {idleExpired && (
          <div className="card" style={{ background: 'var(--warning-bg)', color: 'var(--warning-text)', padding: '0.75rem', marginBottom: '1rem' }}>
            Your previous administrator session locked automatically after 15 minutes of inactivity.
          </div>
        )}

        {error && (
          <div className="card" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)', padding: '0.75rem', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">Administrator Email</label>
            <input
              id="admin-email"
              type="email"
              className="form-input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@menged.et"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              className="form-input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            <ShieldCheck size={16} /> {loading ? 'Verifying...' : 'Sign In to Admin Control Center'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Student or Opportunity Provider?{' '}
          <Link to="/login" style={{ color: 'var(--color-vibrant-emerald)', fontWeight: 600 }}>
            Regular Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
