import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkMinus, ClipboardCheck, Folder } from 'lucide-react';
import { applicationService, savedService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

export function SavedOpportunitiesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [folderFilter, setFolderFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSaved = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await savedService.list(folderFilter || undefined);
      setItems(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, [folderFilter]);

  const handleUnsave = async (oppId) => {
    try {
      await savedService.remove(oppId);
      setItems((prev) => prev.filter((i) => i.id !== oppId));
      showToast('Removed from saved opportunities.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMoveToTracker = async (oppId) => {
    try {
      await applicationService.upsert({ opportunity_id: oppId, status: 'Preparing' });
      showToast('Added to Application Tracker (Preparing)!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const folders = [...new Set(items.map((i) => i.folder_tag || 'General'))];

  return (
    <div className="container section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <span className="badge badge-emerald">Bookmarks</span>
          <h1 style={{ marginTop: '0.35rem' }}>Saved Opportunities</h1>
        </div>
        <div className="pill-row">
          <button type="button" className={`pill-btn ${folderFilter === '' ? 'active' : ''}`} onClick={() => setFolderFilter('')}>
            All Folders
          </button>
          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              className={`pill-btn ${folderFilter === folder ? 'active' : ''}`}
              onClick={() => setFolderFilter(folder)}
            >
              <Folder size={13} /> {folder}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading saved opportunities..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadSaved} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No saved opportunities yet"
          description="Bookmark scholarships, internships, or remote jobs while browsing to review and organize them here."
          action={<Link to="/opportunities" className="btn btn-primary btn-sm">Explore Opportunities</Link>}
        />
      ) : (
        <div className="grid-3">
          {items.map((item) => (
            <div key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  <span className="badge badge-emerald">{item.type}</span>
                  <span className="badge badge-gold">{item.folder_tag || 'General'}</span>
                </div>
                <h3 style={{ fontSize: '1.05rem', marginBottom: '0.35rem' }}>
                  <Link to={`/opportunities/${item.id}`}>{item.title}</Link>
                </h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  {item.organization} · {item.deadline ? `Deadline: ${String(item.deadline).slice(0, 10)}` : 'Rolling'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleMoveToTracker(item.id)}>
                  <ClipboardCheck size={14} /> Track
                </button>
                <Link to={`/opportunities/${item.id}`} className="btn btn-outline btn-sm">Details</Link>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleUnsave(item.id)}>
                  <BookmarkMinus size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
