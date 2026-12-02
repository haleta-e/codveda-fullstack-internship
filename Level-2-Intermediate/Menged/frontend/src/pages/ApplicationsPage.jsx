import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Trash2, CheckCircle2 } from 'lucide-react';
import { applicationService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ApplicationAnalyticsPanel } from '../components/dashboard/ApplicationAnalyticsPanel';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

const ALL_STATUSES = [
  'Interested',
  'Preparing',
  'Applied',
  'Assessment',
  'Interview',
  'Accepted',
  'Rejected',
  'Withdrawn',
];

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
    <div className="container section" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <span className="badge badge-emerald">Personal Career Pipeline</span>
        <h1 style={{ marginTop: '0.35rem', marginBottom: '0.35rem' }}>Application Tracker & Analytics</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Track every stage from Interested to Accepted, maintain personal notes, and inspect your progress over time.
        </p>
      </div>

      {/* Analytics + Time-Perspective Charts */}
      <ApplicationAnalyticsPanel />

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
          title="No tracked applications in this view"
          description="Open any opportunity and click 'Track Application' to start monitoring your stages and analytics."
          action={<Link to="/opportunities" className="btn btn-primary btn-sm">Find Opportunities</Link>}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {applications.map((app) => {
            const currentStageIdx = ALL_STATUSES.indexOf(app.status);
            return (
              <div key={app.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.9rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <StatusBadge status={app.status} />
                      <span className="badge badge-neutral">{app.type}</span>
                    </div>
                    <h3 style={{ fontSize: '1.1rem' }}>
                      <Link to={`/opportunities/${app.opportunity_id}`}>{app.opportunity_title}</Link>
                    </h3>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                      {app.organization} · Official Deadline:{' '}
                      {app.opportunity_deadline ? String(app.opportunity_deadline).slice(0, 10) : 'Rolling'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <select
                      aria-label={`Status for ${app.opportunity_title}`}
                      className="form-select"
                      style={{ width: 'auto' }}
                      value={app.status}
                      onChange={(e) => handleUpdate(app.id, { status: e.target.value })}
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(app.id)} title="Remove">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Visual Progress Timeline */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '1rem' }}>
                  {ALL_STATUSES.slice(0, 6).map((stage, idx) => {
                    const reached = currentStageIdx >= idx && app.status !== 'Rejected' && app.status !== 'Withdrawn';
                    return (
                      <span
                        key={stage}
                        className={`badge ${reached ? 'badge-emerald' : 'badge-neutral'}`}
                        style={{ opacity: reached ? 1 : 0.65 }}
                      >
                        {reached && <CheckCircle2 size={11} />} {stage}
                      </span>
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
