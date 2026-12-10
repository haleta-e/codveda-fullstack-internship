import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, FolderLock } from 'lucide-react';
import { userService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { MengedAvatar } from '../components/common/MengedAvatar';

const FIELD_OPTIONS = [
  'Software Engineering',
  'Computer Science',
  'Information Technology',
  'Data Science & AI',
  'Electrical & Computer Engineering',
  'Cloud & Cybersecurity',
  'Development & Technology',
  'Business & FinTech',
];

const LOCATION_OPTIONS = [
  'Addis Ababa / Remote',
  'Addis Ababa',
  'Remote (Global)',
  'Hybrid (Ethiopia)',
  'Adama / Regional',
  'Hawassa / Regional',
  'International / Relocation',
];

const SKILL_OPTIONS = [
  'JavaScript',
  'TypeScript',
  'React',
  'Node.js',
  'Python',
  'Java',
  'PostgreSQL',
  'SQL',
  'Git',
  'Docker',
  'AWS',
  'Linux',
  'Machine Learning',
  'Data Analysis',
  'REST APIs',
  'UI/UX Design',
  'Cybersecurity',
  'Flutter',
];

const OPPORTUNITY_TYPE_OPTIONS = [
  'Internships',
  'Scholarships',
  'Remote jobs',
  'Training programs',
  'Fellowships',
  'Competitions & Hackathons',
  'Graduate Programs',
  'Volunteering',
  'Conferences & Events',
];

const CAREER_OPTIONS = [
  'Full-Stack Development',
  'Frontend Engineering',
  'Backend Engineering',
  'Cloud Engineering',
  'Artificial Intelligence & Data',
  'Mobile App Development',
  'Cybersecurity',
  'Product & UI/UX Design',
  'DevOps & SRE',
  'Tech Research',
];

function ChipSelector({ label, options, selectedArray, onToggle }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
        {options.map((opt) => {
          const active = selectedArray.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              className={`badge ${active ? 'badge-emerald' : 'badge-neutral'}`}
              style={{
                cursor: 'pointer',
                padding: '0.38rem 0.72rem',
                fontSize: '0.82rem',
                border: active ? '1px solid var(--color-vibrant-emerald)' : '1px solid var(--card-border)',
              }}
            >
              {active ? `✓ ${opt}` : opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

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
    skills: [],
    interests: [],
    career_interests: [],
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
          skills: Array.isArray(p.skills) ? p.skills : [],
          interests: Array.isArray(p.interests) ? p.interests : [],
          career_interests: Array.isArray(p.career_interests) ? p.career_interests : [],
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

  const toggleArrayValue = (field, value) => {
    setForm((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [field]: next };
    });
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
            <select name="academic_field" className="form-select" value={form.academic_field} onChange={handleChange}>
              <option value="">Select field...</option>
              {FIELD_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Graduation Year</label>
            <input type="number" name="graduation_year" className="form-input" min={1990} max={2040} value={form.graduation_year} onChange={handleChange} placeholder="2027" />
          </div>
        </div>

        <ChipSelector
          label="Technical & Professional Skills (select all that apply)"
          options={SKILL_OPTIONS}
          selectedArray={form.skills}
          onToggle={(v) => toggleArrayValue('skills', v)}
        />

        <ChipSelector
          label="Opportunity Categories You Want First"
          options={OPPORTUNITY_TYPE_OPTIONS}
          selectedArray={form.interests}
          onToggle={(v) => toggleArrayValue('interests', v)}
        />

        <ChipSelector
          label="Career Tracks & Focus Areas"
          options={CAREER_OPTIONS}
          selectedArray={form.career_interests}
          onToggle={(v) => toggleArrayValue('career_interests', v)}
        />

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Preferred Location</label>
            <select name="preferred_location" className="form-select" value={form.preferred_location} onChange={handleChange}>
              <option value="">Select preferred location...</option>
              {LOCATION_OPTIONS.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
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

      <div className="card" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <FolderLock size={20} color="var(--color-vibrant-emerald)" />
          <div>
            <h3>Personal Document Vault (50 MB Encrypted)</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Upload CVs, essays, report cards, transcripts, and certificates with searchable descriptions.
            </p>
          </div>
        </div>
        <Link to="/documents" className="btn btn-primary btn-sm">
          Open My Documents →
        </Link>
      </div>
    </div>
  );
}
