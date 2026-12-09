import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Building2,
  CalendarClock,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import { applicationService, opportunityService, savedService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Modal } from '../components/common/Modal';

export function OpportunityDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [opportunity, setOpportunity] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [tracked, setTracked] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applyPromptOpen, setApplyPromptOpen] = useState(false);
  const [applyNotes, setApplyNotes] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await opportunityService.getById(id);
        if (active) setOpportunity(res.data);

        if (user && user.role === 'student') {
          const [savedRes, appsRes] = await Promise.all([savedService.list(), applicationService.list()]);
          if (active) {
            setIsSaved((savedRes.data || []).some((s) => s.id === Number(id)));
            setTracked((appsRes.data || []).find((a) => a.opportunity_id === Number(id)) || null);
          }
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, user]);

  const handleToggleSave = async () => {
    if (!user) {
      showToast('Please log in to save opportunities.', 'warning');
      return;
    }
    try {
      if (isSaved) {
        await savedService.remove(opportunity.id);
        setIsSaved(false);
        showToast('Removed from saved opportunities.');
      } else {
        await savedService.save(opportunity.id);
        setIsSaved(true);
        showToast('Saved opportunity!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleTrackApplication = async (status = 'Interested', notes = undefined) => {
    if (!user) {
      showToast('Please log in to track applications.', 'warning');
      return;
    }
    try {
      const res = await applicationService.upsert({
        opportunity_id: opportunity.id,
        status,
        ...(notes !== undefined ? { notes } : {}),
        ...(status === 'Applied' ? { applied_at: new Date().toISOString().slice(0, 10) } : {}),
      });
      setTracked(res.data);
      setApplyPromptOpen(false);
      showToast(`Application Tracker updated (${status})!`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="container section"><LoadingSpinner label="Loading opportunity details..." /></div>;
  if (error) return <div className="container section"><ErrorMessage message={error} /></div>;
  if (!opportunity) return null;

  return (
    <div className="container section" style={{ maxWidth: 920 }}>
      <Link to="/opportunities" className="btn btn-outline btn-sm" style={{ marginBottom: '1.25rem' }}>
        <ArrowLeft size={16} /> Back to Opportunities
      </Link>

      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="badge badge-emerald">{opportunity.type}</span>
            {opportunity.is_featured && <span className="badge badge-gold">Featured</span>}
            {opportunity.is_expired && <span className="badge badge-danger">Expired</span>}
          </div>

          {(!user || user.role === 'student') && (
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleToggleSave}>
                <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? 'Saved' : 'Save Opportunity'}
              </button>
              {tracked ? (
                <Link to="/applications" className="btn btn-gold btn-sm">
                  <ClipboardCheck size={15} /> Tracked: {tracked.status}
                </Link>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTrackApplication('Interested')}>
                  <ClipboardCheck size={15} /> Track Application
                </button>
              )}
            </div>
          )}
        </div>

        <h1 style={{ marginBottom: '0.65rem' }}>{opportunity.title}</h1>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Building2 size={16} /> {opportunity.organization}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <MapPin size={16} /> {opportunity.location || 'Flexible'} ({opportunity.work_arrangement})
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <CalendarClock size={16} /> Deadline: {opportunity.deadline ? String(opportunity.deadline).slice(0, 10) : 'Rolling'}
          </span>
          {opportunity.field && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <GraduationCap size={16} /> {opportunity.field}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          <div>
            <h3 style={{ marginBottom: '0.45rem' }}>Overview & Description</h3>
            <p style={{ whiteSpace: 'pre-line', color: 'var(--text-muted)' }}>{opportunity.description}</p>
          </div>

          {(opportunity.eligibility || opportunity.education_requirements) && (
            <div className="card" style={{ background: 'var(--bg-page)' }}>
              <h3 style={{ marginBottom: '0.45rem' }}>Eligibility & Education Requirements</h3>
              {opportunity.education_requirements && (
                <p style={{ fontWeight: 600, marginBottom: '0.35rem' }}>
                  Education Level: {opportunity.education_requirements}
                </p>
              )}
              {opportunity.eligibility && <p style={{ color: 'var(--text-muted)' }}>{opportunity.eligibility}</p>}
            </div>
          )}

          {Array.isArray(opportunity.required_skills) && opportunity.required_skills.length > 0 && (
            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>Required Skills</h3>
              <div className="pill-row">
                {opportunity.required_skills.map((skill) => (
                  <span key={skill} className="badge badge-neutral">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {opportunity.application_instructions && (
            <div>
              <h3 style={{ marginBottom: '0.45rem' }}>Application Instructions</h3>
              <p style={{ whiteSpace: 'pre-line', color: 'var(--text-muted)' }}>
                {opportunity.application_instructions}
              </p>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid var(--card-border)' }}>
            {opportunity.application_url && (
              <a
                href={opportunity.application_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                onClick={() => {
                  if (user?.role === 'student') {
                    setApplyPromptOpen(true);
                  }
                }}
              >
                Apply on Official Portal <ArrowUpRight size={16} />
              </a>
            )}
            {opportunity.source_url && (
              <a
                href={opportunity.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                Original Source <ExternalLink size={15} />
              </a>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={applyPromptOpen}
        onClose={() => setApplyPromptOpen(false)}
        title="Track Your External Application"
      >
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Because applications are submitted on <strong>{opportunity.organization}</strong>&apos;s
          official portal, register your progress here so Menged can track your stages and send
          deadline reminders.
        </p>
        <div className="form-group">
          <label className="form-label" htmlFor="ext-apply-notes">Optional Notes (e.g., confirmation ID, role track)</label>
          <textarea
            id="ext-apply-notes"
            className="form-textarea"
            rows={2}
            value={applyNotes}
            onChange={(e) => setApplyNotes(e.target.value)}
            placeholder="e.g. Submitted via LinkedIn Easy Apply with updated CV"
          />
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => setApplyPromptOpen(false)}>
            Not Yet
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => handleTrackApplication('Preparing', applyNotes)}
          >
            Save as Preparing
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleTrackApplication('Applied', applyNotes)}
          >
            Yes, Mark as Applied
          </button>
        </div>
      </Modal>
    </div>
  );
}
