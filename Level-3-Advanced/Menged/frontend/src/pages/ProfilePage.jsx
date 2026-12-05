import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { userService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { MengedAvatar } from '../components/common/MengedAvatar';
import { DocumentVaultPlaceholder } from '../components/dashboard/DocumentVaultPlaceholder';

export function ProfilePage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    organization_name: '',
    education_level: '',
    university: '',
    academic_field: '',
    graduation_year: '',
    skills: '',
    interests: '',
    career_interests: '',
    preferred_location: '',
    bio: '',
    cv_url: '',
    portfolio_url: '',
    avatar_style: 'female',
  });
  const [completion, setCompletion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    userService
      .getProfile()
      .then((res) => {
        const p = res.data;
        setCompletion(p.profile_completion || 0);
        setForm({
          name: p.name || '',
          organization_name: p.organization_name || '',
          education_level: p.education_level || '',
          university: p.university || '',
          academic_field: p.academic_field || '',
          graduation_year: p.graduation_year || '',
          skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
          interests: Array.isArray(p.interests) ? p.interests.join(', ') : '',
          career_interests: Array.isArray(p.career_interests) ? p.career_interests.join(', ') : '',
          preferred_location: p.preferred_location || '',
          bio: p.bio || '',
          cv_url: p.cv_url || '',
          portfolio_url: p.portfolio_url || '',
          avatar_style: p.avatar_style || 'female',
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await userService.updateProfile(form);
      setCompletion(res.data.profile_completion || 0);
      await refreshUser();
      showToast('Profile saved! Recommendations updated.');
    } catch (err) {
      setError(err.errors?.length ? err.errors.join(' ') : err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="container section"><LoadingSpinner label="Loading profile..." /></div>;

  return (
    <div className="container section" style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <span className="badge badge-emerald">Personal Profile</span>
          <h1 style={{ marginTop: '0.35rem' }}>Academic Background & Interests</h1>
        </div>
        <span className="badge badge-gold">Completion: {completion}%</span>
      </div>

      {error && <ErrorMessage message={error} />}

      <form className="card" onSubmit={handleSubmit}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input name="name" className="form-input" required value={form.name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label className="form-label">Education Level</label>
            <select name="education_level" className="form-select" value={form.education_level} onChange={handleChange}>
              <option value="">Select level...</option>
              <option value="High School">High School</option>
              <option value="Undergraduate">Undergraduate</option>
              <option value="Bachelor Graduate">Bachelor Graduate</option>
              <option value="Masters Student">Masters Student</option>
              <option value="PhD Candidate">PhD Candidate</option>
            </select>
          </div>
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">University / Institution</label>
            <input name="university" className="form-input" value={form.university} onChange={handleChange} placeholder="e.g. Addis Ababa University" />
          </div>
          <div className="form-group">
            <label className="form-label">Academic Field</label>
            <input name="academic_field" className="form-input" value={form.academic_field} onChange={handleChange} placeholder="e.g. Software Engineering" />
          </div>
          <div className="form-group">
            <label className="form-label">Graduation Year</label>
            <input type="number" name="graduation_year" className="form-input" min={1990} max={2040} value={form.graduation_year} onChange={handleChange} placeholder="2027" />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Skills (comma-separated)</label>
          <input name="skills" className="form-input" value={form.skills} onChange={handleChange} placeholder="e.g. React, Python, Data Analysis, Research" />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Opportunity Interests (comma-separated)</label>
            <input name="interests" className="form-input" value={form.interests} onChange={handleChange} placeholder="e.g. Internships, Scholarships, Remote jobs" />
          </div>
          <div className="form-group">
            <label className="form-label">Career Interests (comma-separated)</label>
            <input name="career_interests" className="form-input" value={form.career_interests} onChange={handleChange} placeholder="e.g. Backend Engineering, AI Research" />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Preferred Location</label>
            <input name="preferred_location" className="form-input" value={form.preferred_location} onChange={handleChange} placeholder="e.g. Addis Ababa / Remote" />
          </div>
          <div className="form-group">
            <label className="form-label">Organization (if Provider)</label>
            <input name="organization_name" className="form-input" value={form.organization_name} onChange={handleChange} />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">External CV URL</label>
            <input type="url" name="cv_url" className="form-input" value={form.cv_url} onChange={handleChange} placeholder="https://drive.google.com/..." />
          </div>
          <div className="form-group">
            <label className="form-label">Portfolio / GitHub URL</label>
            <input type="url" name="portfolio_url" className="form-input" value={form.portfolio_url} onChange={handleChange} placeholder="https://github.com/..." />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Short Bio</label>
          <textarea name="bio" rows={3} className="form-textarea" value={form.bio} onChange={handleChange} placeholder="Tell opportunities providers about your goals..." />
        </div>

        <div className="form-group">
          <label className="form-label">Tech Avatar Style</label>
          <div className="grid-2">
            {['female', 'male'].map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setForm((p) => ({ ...p, avatar_style: style }))}
                className="card"
                style={{
                  padding: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  borderColor: form.avatar_style === style ? 'var(--color-vibrant-emerald)' : 'var(--card-border)',
                  background: form.avatar_style === style ? 'var(--success-bg)' : 'var(--bg-page)',
                }}
              >
                <MengedAvatar variant={style} mood="discover" size={64} showBubble={false} />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{style} Tech Avatar</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {form.avatar_style === style ? 'Selected' : 'Click to choose'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <div style={{ marginTop: '1.5rem' }}>
        <DocumentVaultPlaceholder cvUrl={form.cv_url} portfolioUrl={form.portfolio_url} />
      </div>
    </div>
  );
}
