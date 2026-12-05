import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MengedAvatar } from '../components/common/MengedAvatar';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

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
      showToast(`Welcome back, ${user.name}!`);
      const defaultHome =
        user.role === 'admin'
          ? '/admin'
          : user.role === 'opportunity_provider'
          ? '/provider'
          : '/dashboard';
      const redirectTo = location.state?.from?.pathname || defaultHome;
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section" style={{ maxWidth: 880 }}>
      <div className="grid-2 card" style={{ padding: '2rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <MengedAvatar mood="prepare" message="Welcome back! Let's check your next deadline." size={170} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.75rem' }}>
            Sign in to access saved opportunities, your 8-stage application tracker, and personalized recommendations.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <h2 style={{ marginBottom: '0.35rem' }}>Log In to Menged</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Enter your registered email and password.
          </p>

          {error && (
            <div className="card" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)', padding: '0.75rem', marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@menged.et"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            <LogIn size={16} /> {loading ? 'Signing In...' : 'Log In'}
          </button>

          <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            New to Menged?{' '}
            <Link to="/register" style={{ color: 'var(--color-vibrant-emerald)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
          <p style={{ textAlign: 'center', marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Platform Administrator?{' '}
            <Link to="/admin/login" style={{ color: 'var(--color-accent-gold)', fontWeight: 600 }}>
              Admin Portal Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
