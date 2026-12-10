import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { opportunityService, requestService, submissionService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { SuggestOpportunityForm } from '../components/opportunities/SuggestOpportunityForm';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';

export function SubmissionsPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('submit');

  const [editingSub, setEditingSub] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [reqForm, setReqForm] = useState({
    requested_type: 'Internships',
    academic_field: '',
    organization: '',
    preferred_location: '',
    education_level: '',
    skills: '',
    reference_url: '',
    description: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, subRes, reqRes] = await Promise.all([
        opportunityService.categories(),
        submissionService.mine(),
        requestService.mine(),
      ]);
      setCategories(catRes.data || []);
      setSubmissions(subRes.data || []);
      setRequests(reqRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    try {
      await requestService.create(reqForm);
      showToast('Opportunity request submitted!');
      setReqForm({
        requested_type: 'Internships',
        academic_field: '',
        organization: '',
        preferred_location: '',
        education_level: '',
        skills: '',
        reference_url: '',
        description: '',
      });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingSub) return;
    setSavingEdit(true);
    try {
      await submissionService.updatePending(editingSub.id, {
        title: editingSub.title,
        organization_name: editingSub.organization_name,
        type: editingSub.type,
        field: editingSub.field,
        location: editingSub.location,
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
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="badge badge-emerald">Community & Demand Feedback</span>
        <h1 style={{ marginTop: '0.35rem' }}>Submit Opportunities & Request Openings</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Share opportunities for admin verification, or tell Menged what opportunities you are searching for.
        </p>
      </div>

      <div className="pill-row" style={{ marginBottom: '1.5rem' }}>
        <button type="button" className={`pill-btn ${activeTab === 'submit' ? 'active' : ''}`} onClick={() => setActiveTab('submit')}>
          Submit an Opportunity ({submissions.length})
        </button>
        <button type="button" className={`pill-btn ${activeTab === 'request' ? 'active' : ''}`} onClick={() => setActiveTab('request')}>
          Request Missing Opportunities ({requests.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : activeTab === 'submit' ? (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Submit Opportunity for Review</h3>
            <SuggestOpportunityForm categories={categories} onSuccess={loadData} />
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>My Submitted Opportunities</h3>
            {submissions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                You haven&apos;t submitted any opportunities yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {submissions.map((sub) => (
                  <div key={sub.id} className="card" style={{ background: 'var(--bg-page)', padding: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <strong>{sub.title}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <StatusBadge status={sub.status} />
                        {sub.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setEditingSub({ ...sub })}
                            title="Edit pending submission"
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {sub.organization_name} · {sub.type}
                    </div>
                    {sub.status === 'Rejected' && sub.rejection_reason && (
                      <div style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--danger-text)' }}>
                        <strong>Feedback:</strong> {sub.rejection_reason}
                      </div>
                    )}
                    {sub.status === 'Approved' && sub.admin_notes && (
                      <div style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--success-text)' }}>
                        <strong>Note:</strong> {sub.admin_notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form className="card" onSubmit={handleRequestSubmit}>
            <h3 style={{ marginBottom: '1rem' }}>Request Opportunities You Need</h3>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Opportunity Category</label>
                <select
                  className="form-select"
                  value={reqForm.requested_type}
                  onChange={(e) => setReqForm((p) => ({ ...p, requested_type: e.target.value }))}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Academic / Technical Field *</label>
                <input
                  className="form-input"
                  required
                  value={reqForm.academic_field}
                  onChange={(e) => setReqForm((p) => ({ ...p, academic_field: e.target.value }))}
                  placeholder="e.g. Civil Engineering, AI"
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Preferred Location</label>
                <input
                  className="form-input"
                  value={reqForm.preferred_location}
                  onChange={(e) => setReqForm((p) => ({ ...p, preferred_location: e.target.value }))}
                  placeholder="e.g. Addis Ababa, Remote"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Education Level</label>
                <input
                  className="form-input"
                  value={reqForm.education_level}
                  onChange={(e) => setReqForm((p) => ({ ...p, education_level: e.target.value }))}
                  placeholder="e.g. 3rd Year Undergraduate"
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Target Organization (optional)</label>
                <input
                  className="form-input"
                  value={reqForm.organization}
                  onChange={(e) => setReqForm((p) => ({ ...p, organization: e.target.value }))}
                  placeholder="e.g. Ethiopian Airlines, Google, UNICEF"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reference / LinkedIn URL (optional)</label>
                <input
                  type="url"
                  className="form-input"
                  value={reqForm.reference_url}
                  onChange={(e) => setReqForm((p) => ({ ...p, reference_url: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Relevant Skills (comma-separated)</label>
              <input
                className="form-input"
                value={reqForm.skills}
                onChange={(e) => setReqForm((p) => ({ ...p, skills: e.target.value }))}
                placeholder="e.g. AutoCAD, Python, Data Science"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Details</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={reqForm.description}
                onChange={(e) => setReqForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Tell admins what kind of openings would help you most..."
              />
            </div>
            <button type="submit" className="btn btn-primary">Submit Request</button>
          </form>

          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>My Opportunity Requests</h3>
            {requests.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No opportunity requests submitted yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {requests.map((r) => (
                  <div key={r.id} className="card" style={{ background: 'var(--bg-page)', padding: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong>{r.requested_type || r.category_name} · {r.academic_field}</strong>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <StatusBadge status={r.status} />
                        {r.decision && r.decision !== 'pending' && (
                          <span className={`badge ${r.decision === 'published' ? 'badge-emerald' : 'badge-danger'}`}>
                            {r.decision === 'published' ? 'Published' : 'Rejected'}
                          </span>
                        )}
                      </div>
                    </div>
                    {r.description && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{r.description}</p>}
                    {r.decision_reason && (
                      <div style={{ marginTop: '0.4rem', fontSize: '0.82rem', color: r.decision === 'rejected' ? 'var(--danger-text)' : 'var(--color-vibrant-emerald)' }}>
                        <strong>Decision Note:</strong> {r.decision_reason}
                      </div>
                    )}
                    {r.published_opportunity_id && (
                      <div style={{ marginTop: '0.4rem' }}>
                        <a href={`/opportunities/${r.published_opportunity_id}`} className="badge badge-emerald">
                          View Published Opportunity →
                        </a>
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
              <input
                className="form-input"
                required
                value={editingSub.title || ''}
                onChange={(e) => setEditingSub((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Organization *</label>
                <input
                  className="form-input"
                  required
                  value={editingSub.organization_name || ''}
                  onChange={(e) => setEditingSub((p) => ({ ...p, organization_name: e.target.value }))}
                />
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
              <textarea
                rows={3}
                className="form-textarea"
                required
                value={editingSub.description || ''}
                onChange={(e) => setEditingSub((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Source URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={editingSub.source_url || ''}
                  onChange={(e) => setEditingSub((p) => ({ ...p, source_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Application URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={editingSub.application_url || ''}
                  onChange={(e) => setEditingSub((p) => ({ ...p, application_url: e.target.value }))}
                />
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
