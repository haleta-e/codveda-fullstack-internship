import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MengedAvatar } from '../components/common/MengedAvatar';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'student',
    organization_name: '',
    avatar_style: 'female',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      showToast(`Account created! Welcome to Menged, ${user.name}.`);
      navigate(user.role === 'opportunity_provider' ? '/provider' : '/dashboard');
    } catch (err) {
      setError(err.errors?.length ? err.errors.join(' ') : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section" style={{ maxWidth: 900 }}>
      <div className="grid-2 card" style={{ padding: '2rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <MengedAvatar variant={form.avatar_style} mood="grow" message="Start your Menged journey in under a minute!" size={170} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.75rem' }}>
            Join as a Student/Graduate to save and track applications, or as an Opportunity Provider to post openings for admin review.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <h2 style={{ marginBottom: '0.35rem' }}>Create Your Account</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Your password is securely hashed and protected.
          </p>

          {error && (
            <div className="card" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)', padding: '0.75rem', marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name *</label>
            <input id="reg-name" name="name" className="form-input" required value={form.name} onChange={handleChange} placeholder="e.g. Selamawit Tadesse" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-username">Username (for quick sign-in)</label>
            <input id="reg-username" name="username" className="form-input" value={form.username} onChange={handleChange} placeholder="e.g. selamawit.t" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address *</label>
            <input id="reg-email" type="email" name="email" className="form-input" required value={form.email} onChange={handleChange} placeholder="selam@aau.edu.et" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password (min 6 characters) *</label>
            <input id="reg-password" type="password" name="password" minLength={6} className="form-input" required value={form.password} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-role">Account Type *</label>
            <select id="reg-role" name="role" className="form-select" value={form.role} onChange={handleChange}>
              <option value="student">Student / Graduate</option>
              <option value="opportunity_provider">Opportunity Provider (Organization)</option>
            </select>
          </div>

          {form.role === 'opportunity_provider' && (
            <div className="form-group">
              <label className="form-label" htmlFor="reg-org">Organization Name *</label>
              <input id="reg-org" name="organization_name" className="form-input" required value={form.organization_name} onChange={handleChange} placeholder="e.g. TechEthio Labs" />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Choose Your Tech Avatar</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              {['female', 'male'].map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, avatar_style: style }))}
                  className="card"
                  style={{
                    padding: '0.6rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    borderColor: form.avatar_style === style ? 'var(--color-vibrant-emerald)' : 'var(--card-border)',
                    background: form.avatar_style === style ? 'var(--success-bg)' : 'var(--bg-page)',
                  }}
                >
                  <MengedAvatar variant={style} mood="discover" size={44} showBubble={false} />
                  <span style={{ fontWeight: 700, fontSize: '0.86rem', textTransform: 'capitalize' }}>{style}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            <UserPlus size={16} /> {loading ? 'Creating Account...' : 'Create Account'}
          </button>

          <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--color-vibrant-emerald)', fontWeight: 600 }}>
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
