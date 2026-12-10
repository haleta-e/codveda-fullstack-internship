import { useState } from 'react';
import { submissionService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function SuggestOpportunityForm({ categories = [], onSuccess }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    title: '',
    organization_name: user?.organization_name || '',
    type: categories[0]?.name || 'Internships',
    field: '',
    work_arrangement: 'Unspecified',
    location: '',
    deadline: '',
    description: '',
    eligibility: '',
    education_requirements: '',
    required_skills: '',
    application_instructions: '',
    source_url: '',
    application_url: '',
    submitter_name: '',
    submitter_email: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = user
        ? await submissionService.submit(form)
        : await submissionService.suggestPublic(form);

      showToast(res.message || 'Opportunity submitted for admin review!');
      setForm((prev) => ({
        ...prev,
        title: '',
        field: '',
        location: '',
        deadline: '',
        description: '',
        eligibility: '',
        education_requirements: '',
        required_skills: '',
        application_instructions: '',
        source_url: '',
        application_url: '',
      }));
      onSuccess?.(res.data);
    } catch (err) {
      setError(err.errors?.length ? err.errors.join(' ') : err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="card" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)', marginBottom: '1rem', padding: '0.8rem' }}>
          {error}
        </div>
      )}

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">Opportunity Title *</label>
          <input name="title" className="form-input" required value={form.title} onChange={handleChange} placeholder="e.g. Summer Data Science Internship" />
        </div>
        <div className="form-group">
          <label className="form-label">Organization / University *</label>
          <input name="organization_name" className="form-input" required value={form.organization_name} onChange={handleChange} placeholder="e.g. Addis Ababa University" />
        </div>
      </div>

      <div className="grid-3">
        <div className="form-group">
          <label className="form-label">Category *</label>
          <select name="type" className="form-select" value={form.type} onChange={handleChange}>
            {(categories.length > 0 ? categories : [{ name: 'Internships' }, { name: 'Scholarships' }, { name: 'Remote jobs' }, { name: 'Training programs' }, { name: 'Fellowships' }]).map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Academic / Technical Field</label>
          <input name="field" className="form-input" value={form.field} onChange={handleChange} placeholder="e.g. Computer Science" />
        </div>
        <div className="form-group">
          <label className="form-label">Work Arrangement</label>
          <select name="work_arrangement" className="form-select" value={form.work_arrangement} onChange={handleChange}>
            <option value="Unspecified">Unspecified</option>
            <option value="On-site">On-site</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">Location</label>
          <input name="location" className="form-input" value={form.location} onChange={handleChange} placeholder="e.g. Addis Ababa / Remote" />
        </div>
        <div className="form-group">
          <label className="form-label">Application Deadline</label>
          <input
            type="text"
            name="deadline"
            list="deadline-presets"
            className="form-input"
            value={form.deadline}
            onChange={handleChange}
            placeholder="YYYY-MM-DD, Rolling, or Not specified"
          />
          <datalist id="deadline-presets">
            <option value="Rolling" />
            <option value="Not specified" />
          </datalist>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Description *</label>
        <textarea name="description" rows={3} className="form-textarea" required value={form.description} onChange={handleChange} placeholder="Describe the opportunity, benefits, and scope..." />
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">Eligibility & Education Requirements</label>
          <input name="eligibility" className="form-input" value={form.eligibility} onChange={handleChange} placeholder="e.g. 3rd/4th year students, GPA >= 3.2" />
        </div>
        <div className="form-group">
          <label className="form-label">Required Skills (comma-separated)</label>
          <input name="required_skills" className="form-input" value={form.required_skills} onChange={handleChange} placeholder="e.g. Python, SQL, Communication" />
        </div>
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">Official Source URL</label>
          <input type="url" name="source_url" className="form-input" value={form.source_url} onChange={handleChange} placeholder="https://organization.org/announcement" />
        </div>
        <div className="form-group">
          <label className="form-label">Direct Application URL</label>
          <input type="url" name="application_url" className="form-input" value={form.application_url} onChange={handleChange} placeholder="https://organization.org/apply" />
        </div>
      </div>

      {!user && (
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Your Name (Optional)</label>
            <input name="submitter_name" className="form-input" value={form.submitter_name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label className="form-label">Your Email (Optional)</label>
            <input type="email" name="submitter_email" className="form-input" value={form.submitter_email} onChange={handleChange} />
          </div>
        </div>
      )}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Submitting for Review...' : 'Submit Opportunity Suggestion'}
      </button>
    </form>
  );
}
