import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Trash2, CheckCircle2, BarChart3, XCircle } from 'lucide-react';
import { applicationService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

const PIPELINE_STEPS = ['Interested', 'Preparing', 'Applied', 'Assessment', 'Interview', 'Accepted'];
const ALL_STATUSES = [...PIPELINE_STEPS, 'Rejected', 'Withdrawn'];

/**
 * Application Tracker Page.
 * Every started or interested opportunity displays its own interactive step-by-step progress bar.
 */
export function ApplicationsPage() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingNotes, setEditingNotes] = useState({});

  const loadApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await applicationService.list(statusFilter || undefined);
      setApplications(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, [statusFilter]);

  const handleUpdate = async (appId, updates) => {
    try {
      await applicationService.update(appId, updates);
      showToast('Application progress updated!');
      loadApplications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (appId) => {
    try {
      await applicationService.remove(appId);
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      showToast('Removed from tracker.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container section" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span className="badge badge-emerald">Per-Opportunity Step Tracker</span>
          <h1 style={{ marginTop: '0.35rem', marginBottom: '0.3rem' }}>Application Tracker</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Click any step on a tracked opportunity to update its stage, notes, and dates.
          </p>
        </div>

        <Link to="/analytics" className="btn btn-primary btn-sm">
          <BarChart3 size={15} /> View Outcome & Time Analytics
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="pill-row">
        <button type="button" className={`pill-btn ${statusFilter === '' ? 'active' : ''}`} onClick={() => setStatusFilter('')}>
          All Stages
        </button>
        {ALL_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tracked applications..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadApplications} />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No tracked opportunities yet"
          description="Open any opportunity and click 'Track Application' to start its step-by-step progress tracker."
          action={<Link to="/opportunities" className="btn btn-primary btn-sm">Find Opportunities</Link>}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {applications.map((app) => {
            const currentStepIdx = PIPELINE_STEPS.indexOf(app.status);
            const isClosedNegative = app.status === 'Rejected' || app.status === 'Withdrawn';

            return (
              <div key={app.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <StatusBadge status={app.status} />
                      <span className="badge badge-neutral">{app.type}</span>
                    </div>
                    <h3 style={{ fontSize: '1.12rem' }}>
                      <Link to={`/opportunities/${app.opportunity_id}`}>{app.opportunity_title}</Link>
                    </h3>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                      {app.organization} · Official Deadline:{' '}
                      {app.opportunity_deadline ? String(app.opportunity_deadline).slice(0, 10) : 'Rolling'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${app.status === 'Rejected' ? 'btn-danger' : 'btn-outline'}`}
                      onClick={() => handleUpdate(app.id, { status: 'Rejected' })}
                    >
                      <XCircle size={14} /> Rejected
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${app.status === 'Withdrawn' ? 'btn-gold' : 'btn-outline'}`}
                      onClick={() => handleUpdate(app.id, { status: 'Withdrawn' })}
                    >
                      Withdrawn
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(app.id)} title="Remove from tracker">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Per-Opportunity Interactive Step Progress Bar */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))',
                    gap: '0.5rem',
                    marginBottom: '1rem',
                  }}
                >
                  {PIPELINE_STEPS.map((step, idx) => {
                    const isCurrent = app.status === step;
                    const isDone = !isClosedNegative && currentStepIdx >= idx;
                    return (
                      <button
                        key={step}
                        type="button"
                        onClick={() => handleUpdate(app.id, { status: step })}
                        style={{
                          padding: '0.55rem 0.65rem',
                          borderRadius: 'var(--radius-sm)',
                          border: `1.5px solid ${
                            isCurrent
                              ? 'var(--color-vibrant-emerald)'
                              : isDone
                              ? 'var(--color-vibrant-emerald)'
                              : 'var(--card-border)'
                          }`,
                          background: isCurrent
                            ? 'var(--color-vibrant-emerald)'
                            : isDone
                            ? 'var(--success-bg)'
                            : 'var(--bg-page)',
                          color: isCurrent ? '#ffffff' : isDone ? 'var(--success-text)' : 'var(--text-muted)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        }}
                      >
                        <span>{idx + 1}. {step}</span>
                        {isDone && <CheckCircle2 size={14} />}
                      </button>
                    );
                  })}
                </div>

                {/* Dates & Notes */}
                <div className="grid-3" style={{ alignItems: 'end', marginBottom: '0.75rem' }}>
                  <div>
                    <label className="form-label">Applied Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={app.applied_at ? String(app.applied_at).slice(0, 10) : ''}
                      onChange={(e) => handleUpdate(app.id, { applied_at: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label">Personal Target Deadline</label>
                    <input
                      type="date"
                      className="form-input"
                      value={app.personal_deadline ? String(app.personal_deadline).slice(0, 10) : ''}
                      onChange={(e) => handleUpdate(app.id, { personal_deadline: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Personal notes..."
                      value={editingNotes[app.id] !== undefined ? editingNotes[app.id] : app.notes || ''}
                      onChange={(e) => setEditingNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleUpdate(app.id, { notes: editingNotes[app.id] ?? app.notes ?? '' })}
                    >
                      Save
                    </button>
                  </div>
                </div>

                {/* Status History */}
                {Array.isArray(app.history) && app.history.length > 0 && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--card-border)', paddingTop: '0.65rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
                      <Clock size={13} /> History:
                    </span>
                    {app.history.map((h) => (
                      <span key={h.id}>
                        {h.new_status} ({new Date(h.changed_at).toLocaleDateString()})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
