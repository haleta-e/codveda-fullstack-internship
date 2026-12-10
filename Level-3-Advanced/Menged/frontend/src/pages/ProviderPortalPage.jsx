import { useEffect, useState } from 'react';
import { Pencil, Building2 } from 'lucide-react';
import { opportunityService, submissionService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SuggestOpportunityForm } from '../components/opportunities/SuggestOpportunityForm';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';

/**
 * Dedicated Opportunity Provider Portal.
 * Strictly scoped to suggesting opportunities and tracking whether Admin approved or rejected them.
 */
export function ProviderPortalPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingSub, setEditingSub] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, subRes] = await Promise.all([
        opportunityService.categories(),
        submissionService.mine(),
      ]);
      setCategories(catRes.data || []);
      setSubmissions(subRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingSub) return;
    setSavingEdit(true);
    try {
      await submissionService.updatePending(editingSub.id, {
        title: editingSub.title,
        organization_name: editingSub.organization_name,
        deadline: editingSub.deadline ? String(editingSub.deadline).slice(0, 10) : '',
        description: editingSub.description,
        application_url: editingSub.application_url,
        source_url: editingSub.source_url,
      });
      showToast('Pending submission updated!');
      setEditingSub(null);
      loadData();
    } catch (err) {
      showToast(err.errors?.length ? err.errors.join(' ') : err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="container section">
      <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span className="badge badge-gold">
            <Building2 size={12} /> Opportunity Provider Portal
          </span>
          <h1 style={{ marginTop: '0.35rem', marginBottom: '0.25rem' }}>
            {user?.organization_name || user?.name}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Submit opportunities for administrator verification and track approval status.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <span className="badge badge-gold">Pending: {submissions.filter((s) => s.status === 'Pending').length}</span>
          <span className="badge badge-emerald">Approved: {submissions.filter((s) => s.status === 'Approved').length}</span>
          <span className="badge badge-danger">Rejected: {submissions.filter((s) => s.status === 'Rejected').length}</span>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your submissions..." />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Suggest an Opportunity</h3>
            <SuggestOpportunityForm categories={categories} onSuccess={loadData} />
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Submission Approval Status</h3>
            {submissions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No opportunities submitted yet. Use the form to submit your first listing for admin review.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {submissions.map((sub) => (
                  <div key={sub.id} className="card" style={{ background: 'var(--bg-page)', padding: '0.95rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <strong>{sub.title}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <StatusBadge status={sub.status} />
                        {sub.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setEditingSub({ ...sub })}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {sub.organization_name} · {sub.type} · Submitted {new Date(sub.created_at).toLocaleDateString()}
                    </div>
                    {sub.status === 'Approved' && (
                      <div style={{ marginTop: '0.4rem', fontSize: '0.82rem', color: 'var(--success-text)' }}>
                        Approved by Administrator and published live.
                      </div>
                    )}
                    {sub.status === 'Rejected' && sub.rejection_reason && (
                      <div style={{ marginTop: '0.4rem', fontSize: '0.82rem', color: 'var(--danger-text)' }}>
                        <strong>Rejection Reason:</strong> {sub.rejection_reason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Modal isOpen={Boolean(editingSub)} onClose={() => setEditingSub(null)} title="Edit Pending Submission">
        {editingSub && (
          <form onSubmit={handleSaveEdit}>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" required value={editingSub.title || ''} onChange={(e) => setEditingSub((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Organization *</label>
                <input className="form-input" required value={editingSub.organization_name || ''} onChange={(e) => setEditingSub((p) => ({ ...p, organization_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input
                  type="text"
                  list="deadline-presets"
                  className="form-input"
                  value={editingSub.deadline ? String(editingSub.deadline).slice(0, 10) : ''}
                  onChange={(e) => setEditingSub((p) => ({ ...p, deadline: e.target.value }))}
                  placeholder="YYYY-MM-DD, Rolling, or Not specified"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea rows={3} className="form-textarea" required value={editingSub.description || ''} onChange={(e) => setEditingSub((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Source URL</label>
                <input type="url" className="form-input" value={editingSub.source_url || ''} onChange={(e) => setEditingSub((p) => ({ ...p, source_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Application URL</label>
                <input type="url" className="form-input" value={editingSub.application_url || ''} onChange={(e) => setEditingSub((p) => ({ ...p, application_url: e.target.value }))} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingSub(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingEdit}>
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
