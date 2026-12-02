import { FolderLock, FileText, Sparkles, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Upcoming Level 3 Feature Container: Personal Document Vault.
 * Surfaces planned document capabilities cleanly without complicating Level 2 storage.
 */
export function DocumentVaultPlaceholder({ cvUrl, portfolioUrl }) {
  return (
    <div
      className="card"
      style={{
        borderStyle: 'dashed',
        borderColor: 'var(--color-accent-gold)',
        background: 'linear-gradient(135deg, var(--bg-card), var(--color-emerald-canvas-alt))',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'var(--color-gold-light)',
              color: '#92400E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FolderLock size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem' }}>Personal Document Vault</h3>
            <span className="badge badge-gold">
              <Sparkles size={12} /> Coming Soon · Level 3
            </span>
          </div>
        </div>

        <Link to="/profile" className="btn btn-outline btn-sm">
          Manage Profile Links
        </Link>
      </div>

      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
        Direct CV, academic transcript, certificate, and personal statement file storage with
        document previews will launch in Level 3. Meanwhile, you can keep external CV and portfolio
        links synced on your profile:
      </p>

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
    </div>
  );
}
