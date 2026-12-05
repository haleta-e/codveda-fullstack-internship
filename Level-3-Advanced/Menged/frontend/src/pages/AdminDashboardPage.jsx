import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Check,
  X,
  RefreshCw,
  Archive,
  Plus,
  Trash2,
  Star,
  Pencil,
  Power,
  LayoutDashboard,
  Inbox,
  Briefcase,
  Bot,
  Users,
  MessageSquarePlus,
  FolderKanban,
} from 'lucide-react';
import { adminService, opportunityService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Modal } from '../components/common/Modal';

const PIE_COLORS = ['#059669', '#F59E0B', '#3B82F6', '#8B5CF6', '#0EA5E9', '#EF4444'];

const EMPTY_OPP_FORM = {
  title: '',
  organization: '',
  organization_logo: '',
  type: 'Internships',
  field: '',
  work_arrangement: 'Hybrid',
  location: '',
  deadline: '',
  description: '',
  eligibility: '',
  education_requirements: '',
  required_skills: '',
  application_instructions: '',
  application_url: '',
  source_url: '',
  publication_status: 'published',
  is_featured: false,
};

export function AdminDashboardPage() {
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [oppSearch, setOppSearch] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubIds, setSelectedSubIds] = useState(new Set());
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userFieldFilter, setUserFieldFilter] = useState('');
  const [userUniFilter, setUserUniFilter] = useState('');
  const [requestsData, setRequestsData] = useState({ items: [], insights: null });
  const [categories, setCategories] = useState([]);
  const [sources, setSources] = useState([]);
  const [schedulerMeta, setSchedulerMeta] = useState({ enabled: false, cron: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states so lists remain spacious and un-compacted
  const [createOppOpen, setCreateOppOpen] = useState(false);
  const [oppForm, setOppForm] = useState(EMPTY_OPP_FORM);
  const [editingOpp, setEditingOpp] = useState(null);

  const [createCatOpen, setCreateCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const [createSourceOpen, setCreateSourceOpen] = useState(false);
  const [newSource, setNewSource] = useState({
    name: '',
    source_kind: 'rss',
    feed_url: '',
    default_type: 'Internships',
    keyword_filters: '',
    auto_publish: false,
  });

  const loadAllAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, oppRes, subRes, usrRes, reqRes, catRes, srcRes] = await Promise.all([
        adminService.overview(),
        adminService.opportunities({ search: oppSearch, limit: 50 }),
        adminService.submissions({ limit: 50 }),
        adminService.users({
          search: userSearch,
          role: userRoleFilter,
          field: userFieldFilter,
          university: userUniFilter,
          limit: 50,
        }),
        adminService.requests({ limit: 50 }),
        adminService.categories(),
        adminService.sources(),
      ]);
      setOverview(ovRes.data);
      setOpportunities(oppRes.data || []);
      setSubmissions(subRes.data || []);
      setUsers(usrRes.data || []);
      setRequestsData({ items: reqRes.data || [], insights: reqRes.insights || null });
      setCategories(catRes.data || []);
      setSources(srcRes.data || []);
      setSchedulerMeta({
        enabled: Boolean(srcRes.scheduler_enabled),
        cron: srcRes.scheduler_cron || '0 */12 * * *',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const handleCreateOpportunity = async (e) => {
    e.preventDefault();
    try {
      await opportunityService.create(oppForm);
      showToast('Opportunity published!');
      setOppForm({ ...EMPTY_OPP_FORM, type: categories[0]?.name || 'Internships' });
      setCreateOppOpen(false);
      loadAllAdminData();
    } catch (err) {
      showToast(err.errors?.length ? err.errors.join(' ') : err.message, 'error');
    }
  };

  const handleSaveEditedOpportunity = async (e) => {
    e.preventDefault();
    if (!editingOpp) return;
    try {
      await opportunityService.update(editingOpp.id, {
        ...editingOpp,
        deadline: editingOpp.deadline ? String(editingOpp.deadline).slice(0, 10) : '',
      });
      showToast('Opportunity updated!');
      setEditingOpp(null);
      loadAllAdminData();
    } catch (err) {
      showToast(err.errors?.length ? err.errors.join(' ') : err.message, 'error');
    }
  };

  const handleToggleFeatured = async (opp) => {
    try {
      await opportunityService.update(opp.id, { is_featured: !opp.is_featured });
      showToast(opp.is_featured ? 'Removed featured highlight.' : 'Marked as Featured!');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteOpp = async (id) => {
    try {
      await opportunityService.remove(id);
      showToast('Opportunity deleted.');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleArchiveExpired = async () => {
    try {
      const res = await adminService.archiveExpired();
      showToast(res.message);
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReviewSubmission = async (id, action) => {
    try {
      if (action === 'approve') {
        await adminService.approveSubmission(id, {});
        showToast('Submission approved and published!');
      } else {
        const reason = window.prompt('Enter rejection reason for the submitter:', 'Incomplete or expired details.');
        if (!reason) return;
        await adminService.rejectSubmission(id, { rejection_reason: reason });
        showToast('Submission rejected.');
      }
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBulkReview = async (action) => {
    const ids = [...selectedSubIds];
    if (ids.length === 0) return;
    try {
      const res = await adminService.bulkReviewSubmissions({ ids, action });
      showToast(res.message);
      setSelectedSubIds(new Set());
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSyncSources = async (sourceId = null) => {
    try {
      showToast('Synchronizing collection source(s)...');
      const res = await adminService.syncSources(sourceId);
      const summaryText = (res.data || [])
        .map((r) => `${r.source_name}: ${r.imported} imported (${r.status})`)
        .join(' | ');
      showToast(summaryText || res.message);
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleSourceField = async (src, field) => {
    try {
      await adminService.updateSource(src.id, { [field]: !src[field] });
      showToast(`Updated "${src.name}".`);
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteSource = async (id) => {
    try {
      await adminService.deleteSource(id);
      showToast('Collection source deleted.');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateSource = async (e) => {
    e.preventDefault();
    try {
      await adminService.createSource(newSource);
      showToast('Collection source added!');
      setNewSource({
        name: '',
        source_kind: 'rss',
        feed_url: '',
        default_type: 'Internships',
        keyword_filters: '',
        auto_publish: false,
      });
      setCreateSourceOpen(false);
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUserUpdate = async (userId, updates) => {
    try {
      await adminService.updateUser(userId, updates);
      showToast('User account updated.');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Delete user "${user.email}"?`)) return;
    try {
      const res = await adminService.deleteUser(user.id);
      showToast(res.message);
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRequestStatus = async (reqId, status) => {
    try {
      await adminService.updateRequestStatus(reqId, { status });
      showToast('Request status updated.');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await adminService.createCategory({ name: newCatName, description: newCatDesc });
      setNewCatName('');
      setNewCatDesc('');
      setCreateCatOpen(false);
      showToast('Category added!');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await adminService.updateCategory(cat.id, { is_active: !cat.is_active });
      showToast(`Category "${cat.name}" ${cat.is_active ? 'deactivated' : 'activated'}.`);
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await adminService.deleteCategory(catId);
      showToast('Category deleted.');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="container section"><LoadingSpinner label="Loading Administrator Dashboard..." /></div>;
  if (error) return <div className="container section"><ErrorMessage message={error} onRetry={loadAllAdminData} /></div>;

  const metrics = overview?.metrics || {};
  const charts = overview?.charts || {};

  const navItems = [
    { key: 'overview', label: 'Overview & Insights', icon: LayoutDashboard },
    { key: 'submissions', label: 'Submissions Queue', count: metrics.pending_submissions || 0, icon: Inbox },
    { key: 'opportunities', label: 'Opportunities', count: opportunities.length, icon: Briefcase },
    { key: 'sources', label: 'Auto Collection', count: sources.length, icon: Bot },
    { key: 'users', label: 'User Management', count: metrics.total_users || 0, icon: Users },
    { key: 'requests', label: 'User Requests', count: metrics.open_requests || 0, icon: MessageSquarePlus },
    { key: 'categories', label: 'Categories', count: categories.length, icon: FolderKanban },
  ];

  return (
    <div className="container section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <span className="badge badge-gold">Administrator Control Center</span>
          <h1 style={{ marginTop: '0.35rem' }}>Platform Overview & Moderation</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleArchiveExpired}>
            <Archive size={15} /> Archive Expired
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSyncSources()}>
            <RefreshCw size={15} /> Sync Automated Sources
          </button>
        </div>
      </div>

      <div className="admin-shell">
        {/* Clean Left Sidebar */}
        <aside className="card admin-sidebar" style={{ padding: '0.75rem' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`admin-nav-btn ${tab === item.key ? 'active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <Icon size={16} /> {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`badge ${tab === item.key ? 'badge-gold' : 'badge-neutral'}`}
                    style={{ fontSize: '0.72rem' }}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
          {tab === 'overview' && (
            <>
              <div className="grid-4">
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Active Published</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-vibrant-emerald)' }}>
                    {metrics.active_published_opportunities}
                  </div>
                </div>
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Pending Submissions</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-accent-gold)' }}>
                    {metrics.pending_submissions}
                  </div>
                </div>
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Registered Users</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{metrics.total_users}</div>
                </div>
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Expired / Open Requests</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>
                    {metrics.expired_opportunities} / {metrics.open_requests}
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <h4 style={{ marginBottom: '0.75rem' }}>Users by Academic Field</h4>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={charts.users_by_field || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                        <XAxis dataKey="field" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <h4 style={{ marginBottom: '0.75rem' }}>Users by University</h4>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={charts.users_by_university || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                        <XAxis dataKey="university" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <h4 style={{ marginBottom: '0.75rem' }}>Most Requested Opportunity Categories</h4>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={charts.requested_categories || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                        <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <h4 style={{ marginBottom: '0.75rem' }}>Published Opportunities by Category</h4>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={charts.opportunities_by_category || []} dataKey="count" nameKey="category" outerRadius={84}>
                          {(charts.opportunities_by_category || []).map((entry, idx) => (
                            <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'submissions' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem' }}>
                <div>
                  <h3>Submission Moderation Queue</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Review suggestions from visitors, students, partners, and automated Tier 2 feeds.
                  </p>
                </div>
                {selectedSubIds.size > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleBulkReview('approve')}>
                      Approve Selected ({selectedSubIds.size})
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleBulkReview('reject')}>
                      Reject Selected ({selectedSubIds.size})
                    </button>
                  </div>
                )}
              </div>

              {submissions.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', padding: '1rem 0' }}>No submissions in the queue yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: 42 }}>Pick</th>
                        <th>Title & Organization</th>
                        <th>Origin</th>
                        <th>Category</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((sub) => (
                        <tr key={sub.id}>
                          <td>
                            {sub.status === 'Pending' && (
                              <input
                                type="checkbox"
                                checked={selectedSubIds.has(sub.id)}
                                onChange={(e) => {
                                  setSelectedSubIds((prev) => {
                                    const next = new Set(prev);
                                    if (e.target.checked) next.add(sub.id);
                                    else next.delete(sub.id);
                                    return next;
                                  });
                                }}
                              />
                            )}
                          </td>
                          <td>
                            <strong>{sub.title}</strong>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{sub.organization_name}</div>
                          </td>
                          <td><span className="badge badge-neutral">{sub.submission_origin}</span></td>
                          <td>{sub.type}</td>
                          <td><StatusBadge status={sub.status} /></td>
                          <td>
                            {sub.status === 'Pending' ? (
                              <div style={{ display: 'flex', gap: '0.45rem' }}>
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReviewSubmission(sub.id, 'approve')}>
                                  <Check size={14} /> Approve
                                </button>
                                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleReviewSubmission(sub.id, 'reject')}>
                                  <X size={14} /> Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Reviewed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'opportunities' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem' }}>
                <div>
                  <h3>Published & Archived Opportunities</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Manage listings, toggle featured highlights, edit details, or publish a new opportunity.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <input
                    className="form-input"
                    style={{ width: 220 }}
                    placeholder="Filter opportunities..."
                    value={oppSearch}
                    onChange={(e) => setOppSearch(e.target.value)}
                  />
                  <button type="button" className="btn btn-outline btn-sm" onClick={loadAllAdminData}>Search</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOppOpen(true)}>
                    <Plus size={15} /> New Opportunity
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Opportunity</th>
                      <th>Category</th>
                      <th>Deadline</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {opportunities.map((opp) => (
                      <tr key={opp.id}>
                        <td>
                          <strong>{opp.title}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {opp.organization} · {opp.location || opp.work_arrangement}
                          </div>
                        </td>
                        <td><span className="badge badge-emerald">{opp.type}</span></td>
                        <td>{opp.deadline ? String(opp.deadline).slice(0, 10) : 'Rolling'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <StatusBadge status={opp.publication_status} />
                            {opp.is_featured && <span className="badge badge-gold">Featured</span>}
                            {opp.is_expired && <span className="badge badge-danger">Expired</span>}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() =>
                                setEditingOpp({
                                  ...opp,
                                  required_skills: Array.isArray(opp.required_skills) ? opp.required_skills.join(', ') : '',
                                })
                              }
                              title="Edit Opportunity"
                            >
                              <Pencil size={14} />
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleFeatured(opp)} title="Toggle Featured">
                              <Star size={14} fill={opp.is_featured ? 'currentColor' : 'none'} />
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteOpp(opp.id)} title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'sources' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem' }}>
                <div>
                  <h3>Automated Collection Sources</h3>
                  <div style={{ marginTop: '0.3rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Background Scheduler:{' '}
                    <span className={`badge ${schedulerMeta.enabled ? 'badge-emerald' : 'badge-neutral'}`}>
                      {schedulerMeta.enabled ? `Active (${schedulerMeta.cron})` : 'Manual Sync Only'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSyncSources()}>
                    <RefreshCw size={14} /> Sync All
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateSourceOpen(true)}>
                    <Plus size={14} /> Add Source
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {sources.map((src) => (
                  <div key={src.id} className="card" style={{ background: 'var(--bg-page)', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
                      <strong>{src.name}</strong>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <span className={`badge ${src.auto_publish ? 'badge-emerald' : 'badge-gold'}`}>
                          {src.auto_publish ? 'Tier 1: Auto-Publish' : 'Tier 2: Pending Queue'}
                        </span>
                        <span className={`badge ${src.is_active ? 'badge-info' : 'badge-neutral'}`}>
                          {src.is_active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.55rem', wordBreak: 'break-all' }}>
                      {src.source_kind.toUpperCase()} · Last sync:{' '}
                      {src.last_synced_at
                        ? `${new Date(src.last_synced_at).toLocaleString()} (${src.last_sync_count} imported · ${src.last_sync_status})`
                        : 'Never'}
                    </div>
                    {src.last_error && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--danger-text)', marginBottom: '0.55rem' }}>
                        Last Error: {src.last_error}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSyncSources(src.id)}>
                        <RefreshCw size={13} /> Sync Now
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleSourceField(src, 'auto_publish')}>
                        Switch Trust Tier
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleSourceField(src, 'is_active')}>
                        <Power size={13} /> {src.is_active ? 'Pause' : 'Resume'}
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteSource(src.id)}>
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card">
              <div style={{ marginBottom: '1rem' }}>
                <h3>User Management & Insights</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Search and filter registered users by role, academic field, or university.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
                <input
                  className="form-input"
                  style={{ maxWidth: 210 }}
                  placeholder="Name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                <input
                  className="form-input"
                  style={{ maxWidth: 170 }}
                  placeholder="Academic field..."
                  value={userFieldFilter}
                  onChange={(e) => setUserFieldFilter(e.target.value)}
                />
                <input
                  className="form-input"
                  style={{ maxWidth: 170 }}
                  placeholder="University..."
                  value={userUniFilter}
                  onChange={(e) => setUserUniFilter(e.target.value)}
                />
                <select
                  className="form-select"
                  style={{ maxWidth: 180 }}
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="">All Roles</option>
                  <option value="student">Student</option>
                  <option value="opportunity_provider">Opportunity Provider</option>
                  <option value="admin">Administrator</option>
                </select>
                <button type="button" className="btn btn-primary btn-sm" onClick={loadAllAdminData}>Apply Filters</button>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Academic Background</th>
                      <th>Activity</th>
                      <th>Role</th>
                      <th>Account Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.name}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{u.email}</div>
                        </td>
                        <td>
                          <div>{u.academic_field || '—'}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.university || '—'}</div>
                        </td>
                        <td style={{ fontSize: '0.82rem' }}>
                          Saved: {u.saved_count} · Tracked: {u.applications_count}
                        </td>
                        <td>
                          <select
                            className="form-select"
                            style={{ width: 'auto', padding: '0.38rem 0.65rem' }}
                            value={u.role}
                            onChange={(e) => handleUserUpdate(u.id, { role: e.target.value })}
                          >
                            <option value="student">student</option>
                            <option value="opportunity_provider">opportunity_provider</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${u.is_active ? 'btn-outline' : 'btn-danger'}`}
                              onClick={() => handleUserUpdate(u.id, { is_active: !u.is_active })}
                            >
                              {u.is_active ? 'Active' : 'Deactivated'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteUser(u)}
                              title="Delete duplicate or test user"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'requests' && (
            <div className="card">
              <h3 style={{ marginBottom: '0.35rem' }}>User Opportunity Requests</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Requests from students showing which categories and fields they need most.
              </p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Requester</th>
                      <th>Category & Field</th>
                      <th>Location / Level</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requestsData.items.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.user_name}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.user_email}</div>
                        </td>
                        <td>
                          <strong>{r.requested_type || r.category_name}</strong> · {r.academic_field}
                          {r.description && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{r.description}</div>}
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>
                          {r.preferred_location || 'Any'} · {r.education_level || 'Any'}
                        </td>
                        <td>
                          <select
                            className="form-select"
                            style={{ width: 'auto' }}
                            value={r.status}
                            onChange={(e) => handleRequestStatus(r.id, e.target.value)}
                          >
                            <option value="Open">Open</option>
                            <option value="In Review">In Review</option>
                            <option value="Fulfilled">Fulfilled</option>
                            <option value="Closed">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
                <div>
                  <h3>Standardized Categories</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Manage category classifications enforced by PostgreSQL.
                  </p>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateCatOpen(true)}>
                  <Plus size={14} /> New Category
                </button>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name & Description</th>
                      <th>Active Listings</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td>
                          <strong>{cat.name}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{cat.description}</div>
                        </td>
                        <td><span className="badge badge-emerald">{cat.active_opportunities_count}</span></td>
                        <td>
                          <span className={`badge ${cat.is_active ? 'badge-info' : 'badge-neutral'}`}>
                            {cat.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleCategory(cat)}>
                              {cat.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteCategory(cat.id)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CREATE OPPORTUNITY MODAL */}
      <Modal isOpen={createOppOpen} onClose={() => setCreateOppOpen(false)} title="Publish New Official Opportunity">
        <form onSubmit={handleCreateOpportunity}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" required value={oppForm.title} onChange={(e) => setOppForm((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Organization *</label>
              <input className="form-input" required value={oppForm.organization} onChange={(e) => setOppForm((p) => ({ ...p, organization: e.target.value }))} />
            </div>
          </div>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" value={oppForm.type} onChange={(e) => setOppForm((p) => ({ ...p, type: e.target.value }))}>
                {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Work Arrangement</label>
              <select className="form-select" value={oppForm.work_arrangement} onChange={(e) => setOppForm((p) => ({ ...p, work_arrangement: e.target.value }))}>
                <option value="Unspecified">Unspecified</option>
                <option value="On-site">On-site</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input type="date" className="form-input" value={oppForm.deadline} onChange={(e) => setOppForm((p) => ({ ...p, deadline: e.target.value }))} />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Academic / Technical Field</label>
              <input className="form-input" value={oppForm.field} onChange={(e) => setOppForm((p) => ({ ...p, field: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-input" value={oppForm.location} onChange={(e) => setOppForm((p) => ({ ...p, location: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea rows={3} className="form-textarea" required value={oppForm.description} onChange={(e) => setOppForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Eligibility Criteria</label>
              <input className="form-input" value={oppForm.eligibility} onChange={(e) => setOppForm((p) => ({ ...p, eligibility: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Education Requirements</label>
              <input className="form-input" value={oppForm.education_requirements} onChange={(e) => setOppForm((p) => ({ ...p, education_requirements: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Required Skills (comma-separated)</label>
            <input className="form-input" value={oppForm.required_skills} onChange={(e) => setOppForm((p) => ({ ...p, required_skills: e.target.value }))} />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Application URL</label>
              <input type="url" className="form-input" value={oppForm.application_url} onChange={(e) => setOppForm((p) => ({ ...p, application_url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Original Source URL</label>
              <input type="url" className="form-input" value={oppForm.source_url} onChange={(e) => setOppForm((p) => ({ ...p, source_url: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.9rem' }}>
              <input type="checkbox" checked={oppForm.is_featured} onChange={(e) => setOppForm((p) => ({ ...p, is_featured: e.target.checked }))} />
              Feature on Homepage
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreateOppOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm">Publish</button>
            </div>
          </div>
        </form>
      </Modal>

      {/* EDIT OPPORTUNITY MODAL */}
      <Modal isOpen={Boolean(editingOpp)} onClose={() => setEditingOpp(null)} title="Edit Opportunity">
        {editingOpp && (
          <form onSubmit={handleSaveEditedOpportunity}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" required value={editingOpp.title || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Organization *</label>
                <input className="form-input" required value={editingOpp.organization || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, organization: e.target.value }))} />
              </div>
            </div>
            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={editingOpp.type || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, type: e.target.value }))}>
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editingOpp.publication_status || 'published'} onChange={(e) => setEditingOpp((p) => ({ ...p, publication_status: e.target.value }))}>
                  <option value="published">published</option>
                  <option value="archived">archived</option>
                  <option value="draft">draft</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input type="date" className="form-input" value={editingOpp.deadline ? String(editingOpp.deadline).slice(0, 10) : ''} onChange={(e) => setEditingOpp((p) => ({ ...p, deadline: e.target.value }))} />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Field</label>
                <input className="form-input" value={editingOpp.field || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, field: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input className="form-input" value={editingOpp.location || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, location: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea rows={3} className="form-textarea" required value={editingOpp.description || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Required Skills (comma-separated)</label>
              <input className="form-input" value={editingOpp.required_skills || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, required_skills: e.target.value }))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Application URL</label>
                <input type="url" className="form-input" value={editingOpp.application_url || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, application_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source URL</label>
                <input type="url" className="form-input" value={editingOpp.source_url || ''} onChange={(e) => setEditingOpp((p) => ({ ...p, source_url: e.target.value }))} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingOpp(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </form>
        )}
      </Modal>

      {/* ADD COLLECTION SOURCE MODAL */}
      <Modal isOpen={createSourceOpen} onClose={() => setCreateSourceOpen(false)} title="Add RSS / JSON Collection Source">
        <form onSubmit={handleCreateSource}>
          <div className="form-group">
            <label className="form-label">Source Name *</label>
            <input className="form-input" required value={newSource.name} onChange={(e) => setNewSource((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Scholarship RSS Feed" />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Feed Type</label>
              <select className="form-select" value={newSource.source_kind} onChange={(e) => setNewSource((p) => ({ ...p, source_kind: e.target.value }))}>
                <option value="rss">RSS Feed</option>
                <option value="json_api">JSON API</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Default Category</label>
              <select className="form-select" value={newSource.default_type} onChange={(e) => setNewSource((p) => ({ ...p, default_type: e.target.value }))}>
                {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Feed URL *</label>
            <input type="url" className="form-input" required value={newSource.feed_url} onChange={(e) => setNewSource((p) => ({ ...p, feed_url: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Keyword Filters (comma-separated)</label>
            <input className="form-input" value={newSource.keyword_filters} onChange={(e) => setNewSource((p) => ({ ...p, keyword_filters: e.target.value }))} placeholder="ethiopia, intern, scholarship" />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '1rem', fontSize: '0.88rem' }}>
            <input type="checkbox" checked={newSource.auto_publish} onChange={(e) => setNewSource((p) => ({ ...p, auto_publish: e.target.checked }))} />
            Tier 1 Trusted Source (auto-publish instead of Pending queue)
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreateSourceOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Add Source</button>
          </div>
        </form>
      </Modal>

      {/* ADD CATEGORY MODAL */}
      <Modal isOpen={createCatOpen} onClose={() => setCreateCatOpen(false)} title="Create Standardized Category">
        <form onSubmit={handleCreateCategory}>
          <div className="form-group">
            <label className="form-label">Category Name *</label>
            <input className="form-input" required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea rows={2} className="form-textarea" value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreateCatOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Create Category</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
