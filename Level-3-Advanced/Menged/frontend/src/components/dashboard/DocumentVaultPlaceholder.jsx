import { useEffect, useState } from 'react';
import {
  FolderLock,
  FileText,
  ExternalLink,
  Upload,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { documentService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../common/Modal';

const DOC_TYPE_LABELS = {
  cv: 'CV / Resume',
  transcript: 'Academic Transcript',
  certificate: 'Certificate',
  personal_statement: 'Personal Statement',
  other: 'Other Document',
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Personal Document Vault: upload, preview, download, and manage CV, transcripts,
 * certificates, and personal statements alongside optional external profile links.
 */
export function DocumentVault({ cvUrl, portfolioUrl }) {
  const { showToast } = useToast();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState('cv');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const loadDocs = async () => {
    try {
      const res = await documentService.list();
      setDocs(res.data || []);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      showToast('Please select a file to upload.', 'warning');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('doc_type', docType);
      fd.append('title', title.trim() || file.name);
      fd.append('file', file);
      const res = await documentService.upload(fd);
      setDocs((prev) => [res.data, ...prev]);
      setTitle('');
      setFile(null);
      e.target.reset();
      showToast('Document saved to your vault.');
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await documentService.remove(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      showToast('Document removed from vault.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.14)',
              color: 'var(--color-vibrant-emerald)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FolderLock size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.08rem' }}>Personal Document Vault</h3>
            <span className="badge badge-emerald">
              <CheckCircle2 size={12} /> Active Storage · {docs.length} file{docs.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
        Securely store and preview your CV, academic transcripts, certificates, and personal
        statements (PDF, DOC, DOCX, PNG, JPG up to 5 MB).
      </p>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="card"
        style={{ padding: '1rem', marginBottom: '1rem', background: 'var(--bg-subtle)' }}
      >
        <div className="grid-3" style={{ gap: '0.75rem', alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="vault-type">Document Type</label>
            <select
              id="vault-type"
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
            <label className="form-label" htmlFor="vault-title">Document Title</label>
            <input
              id="vault-title"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Software Engineering CV 2026"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="vault-file">Choose File *</label>
            <input
              id="vault-file"
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              className="form-input"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary btn-sm" disabled={uploading}>
            <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload to Vault'}
          </button>
        </div>
      </form>

      {/* Stored Documents */}
      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Loading documents...</p>
      ) : docs.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
          No documents uploaded yet. Upload your CV or transcript above to keep them ready for applications.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '1rem' }}>
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="card"
              style={{
                padding: '0.75rem 0.95rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <FileText size={15} color="var(--color-vibrant-emerald)" />
                  <strong style={{ fontSize: '0.92rem' }}>{doc.title}</strong>
                  <span className="badge badge-neutral">
                    {DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {doc.original_filename} · {formatBytes(doc.file_size)}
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
                <a
                  href={documentService.getFileUrl(doc.id, true)}
                  className="btn btn-outline btn-sm"
                >
                  <Download size={14} /> Download
                </a>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(doc.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* External Profile Links */}
      <div className="grid-2">
        <div className="card" style={{ padding: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem', fontWeight: 600 }}>
            <FileText size={16} color="var(--color-vibrant-emerald)" /> External CV Link
          </span>
          {cvUrl ? (
            <a href={cvUrl} target="_blank" rel="noopener noreferrer" className="badge badge-emerald">
              Open <ExternalLink size={12} />
            </a>
          ) : (
            <span className="badge badge-neutral">Not linked</span>
          )}
        </div>

        <div className="card" style={{ padding: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem', fontWeight: 600 }}>
            <FileText size={16} color="var(--color-vibrant-emerald)" /> Portfolio Link
          </span>
          {portfolioUrl ? (
            <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" className="badge badge-emerald">
              Open <ExternalLink size={12} />
            </a>
          ) : (
            <span className="badge badge-neutral">Not linked</span>
          )}
        </div>
      </div>

      {/* Inline Document Preview Modal */}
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

export const DocumentVaultPlaceholder = DocumentVault;
