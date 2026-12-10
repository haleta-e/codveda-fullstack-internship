import { useEffect, useMemo, useState } from 'react';
import {
  FolderLock,
  FileText,
  Upload,
  Eye,
  Download,
  Trash2,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { documentService, userService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

const DOC_TYPE_LABELS = {
  cv: 'CV / Resume',
  essay: 'Essay',
  report_card: 'Report Card',
  transcript: 'Academic Transcript',
  certificate: 'Certificate',
  personal_statement: 'Personal Statement',
  other: 'Other Document',
};

const MAX_STORAGE_BYTES = 50 * 1024 * 1024;

const formatSize = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export function DocumentsPage() {
  const { showToast } = useToast();
  const [docs, setDocs] = useState([]);
  const [storage, setStorage] = useState({ usedBytes: 0, limitBytes: MAX_STORAGE_BYTES });
  const [profileLinks, setProfileLinks] = useState({ cv_url: '', portfolio_url: '' });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [docType, setDocType] = useState('cv');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  const loadVault = async () => {
    setLoading(true);
    try {
      const [docRes, profRes] = await Promise.all([
        documentService.list(),
        userService.getProfile().catch(() => ({ data: {} })),
      ]);
      setDocs(docRes.data || []);
      if (docRes.storage) setStorage(docRes.storage);
      setProfileLinks({
        cv_url: profRes.data?.cv_url || '',
        portfolio_url: profRes.data?.portfolio_url || '',
      });
    } catch (err) {
      showToast(err.message || 'Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVault();
  }, []);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs.filter((d) => {
      if (activeCategory !== 'all' && d.doc_type !== activeCategory) return false;
      if (!q) return true;
      return (
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.description || '').toLowerCase().includes(q) ||
        String(d.original_filename || '').toLowerCase().includes(q)
      );
    });
  }, [docs, activeCategory, searchQuery]);

  const usedPercent = Math.min(100, Math.round((storage.usedBytes / (storage.limitBytes || MAX_STORAGE_BYTES)) * 100));

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      showToast('Please select a file to upload.', 'warning');
      return;
    }
    if (storage.usedBytes + file.size > (storage.limitBytes || MAX_STORAGE_BYTES)) {
      showToast('50 MB storage limit reached. Delete an older file first.', 'error');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('doc_type', docType);
      fd.append('title', title.trim() || file.name);
      if (description.trim()) fd.append('description', description.trim());
      fd.append('file', file);

      const res = await documentService.upload(fd);
      setDocs((prev) => [res.data, ...prev]);
      setStorage((prev) => ({ ...prev, usedBytes: prev.usedBytes + (res.data?.file_size || file.size) }));
      setTitle('');
      setDescription('');
      setFile(null);
      e.target.reset();
      showToast('Document encrypted and saved to your vault.');
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.title}" permanently?`)) return;
    try {
      await documentService.remove(doc.id);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      setStorage((prev) => ({ ...prev, usedBytes: Math.max(0, prev.usedBytes - (doc.file_size || 0)) }));
      showToast('Document removed from vault.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <LoadingSpinner label="Loading Encrypted Document Vault..." />
      </div>
    );
  }

  return (
    <div className="container section" style={{ maxWidth: 980 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <span className="badge badge-emerald">
            <ShieldCheck size={13} /> Encrypted Personal Vault
          </span>
          <h1 style={{ marginTop: '0.35rem' }}>My Documents</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Store CVs, essays, report cards, transcripts, and certificates securely (AES-256-GCM encrypted at rest).
          </p>
        </div>

        {/* 50 MB Storage Quota Meter */}
        <div className="card" style={{ minWidth: 250, padding: '0.85rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.4rem' }}>
            <strong>Storage Quota</strong>
            <span>{formatSize(storage.usedBytes)} / 50 MB ({usedPercent}%)</span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${usedPercent}%`,
                height: '100%',
                background: usedPercent > 85 ? '#DC2626' : 'var(--color-vibrant-emerald)',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      </div>

      {/* Upload Form */}
      <form className="card" onSubmit={handleUpload} style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
          <FolderLock size={18} color="var(--color-vibrant-emerald)" />
          <h3>Upload New Document</h3>
        </div>

        <div className="grid-3" style={{ gap: '0.75rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="doc-type">Category *</label>
            <select
              id="doc-type"
              className="form-select"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
            >
              {Object.entries(DOC_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="doc-title">Title *</label>
            <input
              id="doc-title"
              className="form-input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Grade 12 Report Card / Tech CV"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="doc-file">File (PDF, DOCX, DOC, PNG, JPG · max 5 MB) *</label>
            <input
              id="doc-file"
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              className="form-input"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '0.75rem', marginBottom: '0.85rem' }}>
          <label className="form-label" htmlFor="doc-desc">Description (helps you find it later)</label>
          <input
            id="doc-desc"
            className="form-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Updated for 2026 scholarship & software engineering applications"
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Protected by magic-byte verification, AES-256 encryption, and owner-only no-cache streaming.
          </span>
          <button type="submit" className="btn btn-primary btn-sm" disabled={uploading}>
            <Upload size={14} /> {uploading ? 'Encrypting & Uploading...' : 'Upload Document'}
          </button>
        </div>
      </form>

      {/* Search & Category Filter */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.85rem' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: '2.15rem' }}
              placeholder="Search documents by title, description, or filename..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="pill-row">
          <button
            type="button"
            className={`pill-btn ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            All ({docs.length})
          </button>
          {Object.entries(DOC_TYPE_LABELS).map(([k, label]) => {
            const count = docs.filter((d) => d.doc_type === k).length;
            return (
              <button
                key={k}
                type="button"
                className={`pill-btn ${activeCategory === k ? 'active' : ''}`}
                onClick={() => setActiveCategory(k)}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Document List */}
      {filteredDocs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>
            {docs.length === 0
              ? 'Your vault is empty. Upload your CV, essays, or report cards above.'
              : 'No documents match your current search or category filter.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="card"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.85rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ minWidth: 0, flex: '1 1 300px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <FileText size={16} color="var(--color-vibrant-emerald)" />
                  <strong>{doc.title}</strong>
                  <span className="badge badge-neutral">
                    {DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}
                  </span>
                  {doc.is_encrypted && (
                    <span className="badge badge-emerald" style={{ fontSize: '0.72rem' }}>
                      AES-256 Encrypted
                    </span>
                  )}
                </div>
                {doc.description && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {doc.description}
                  </p>
                )}
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {doc.original_filename} · {formatSize(doc.file_size)} · Added {new Date(doc.created_at).toLocaleDateString()}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {(doc.mime_type === 'application/pdf' || doc.mime_type?.startsWith('image/')) && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    <Eye size={14} /> Preview
                  </button>
                )}
                <a href={documentService.getFileUrl(doc.id, true)} className="btn btn-outline btn-sm">
                  <Download size={14} /> Download
                </a>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(doc)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(profileLinks.cv_url || profileLinks.portfolio_url) && (
        <div className="card" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <strong style={{ fontSize: '0.9rem' }}>Profile Links:</strong>
          {profileLinks.cv_url && (
            <a href={profileLinks.cv_url} target="_blank" rel="noopener noreferrer" className="badge badge-emerald">
              External CV Link ↗
            </a>
          )}
          {profileLinks.portfolio_url && (
            <a href={profileLinks.portfolio_url} target="_blank" rel="noopener noreferrer" className="badge badge-emerald">
              Portfolio Link ↗
            </a>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc ? `Preview: ${previewDoc.title}` : 'Document Preview'}
      >
        {previewDoc && previewDoc.mime_type === 'application/pdf' && (
          <iframe
            src={documentService.getFileUrl(previewDoc.id, false)}
            title={previewDoc.title}
            style={{ width: '100%', height: '65vh', border: '1px solid var(--card-border)', borderRadius: 8 }}
          />
        )}
        {previewDoc && previewDoc.mime_type?.startsWith('image/') && (
          <img
            src={documentService.getFileUrl(previewDoc.id, false)}
            alt={previewDoc.title}
            style={{ maxWidth: '100%', maxHeight: '65vh', borderRadius: 8, display: 'block', margin: '0 auto' }}
          />
        )}
      </Modal>
    </div>
  );
}
