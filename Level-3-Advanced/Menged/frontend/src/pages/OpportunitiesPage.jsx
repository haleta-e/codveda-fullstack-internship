import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { opportunityService, savedService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { FilterPanel } from '../components/opportunities/FilterPanel';
import { OpportunityGrid } from '../components/opportunities/OpportunityGrid';
import { Pagination } from '../components/opportunities/Pagination';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

const DEFAULT_FILTERS = {
  search: '',
  type: '',
  field: '',
  location: '',
  work_arrangement: '',
  deadline_before: '',
  sort: 'newest',
  featured: '',
  page: 1,
};

export function OpportunitiesPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    type: searchParams.get('type') || '',
    featured: searchParams.get('featured') || '',
    sort: user?.role === 'student' ? 'recommended' : 'newest',
  }));

  const debouncedSearch = useDebounce(filters.search, 300);
  const [categories, setCategories] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    opportunityService
      .categories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    savedService
      .list()
      .then((res) => setSavedIds(new Set((res.data || []).map((item) => item.id))))
      .catch(() => {});
  }, [user]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await opportunityService.list({
        search: debouncedSearch,
        type: filters.type,
        field: filters.field,
        location: filters.location,
        work_arrangement: filters.work_arrangement,
        deadline_before: filters.deadline_before,
        sort: filters.sort,
        featured: filters.featured,
        page: filters.page,
        limit: 9,
      });
      setOpportunities(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load opportunities.');
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.type,
    filters.field,
    filters.location,
    filters.work_arrangement,
    filters.deadline_before,
    filters.sort,
    filters.featured,
    filters.page,
  ]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1,
    }));
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleToggleSave = async (opportunityId, isSaved) => {
    if (!user) {
      showToast('Please log in to bookmark opportunities.', 'warning');
      return;
    }
    try {
      if (isSaved) {
        await savedService.remove(opportunityId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(opportunityId);
          return next;
        });
        showToast('Removed from saved list.');
      } else {
        await savedService.save(opportunityId);
        setSavedIds((prev) => new Set(prev).add(opportunityId));
        showToast('Saved opportunity!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container section">
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="badge badge-emerald">Public Directory</span>
        <h1 style={{ marginTop: '0.4rem', marginBottom: '0.35rem' }}>Discover Opportunities</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Filter verified scholarships, internships, remote jobs, fellowships, and training programs.
        </p>
      </div>

      <FilterPanel
        categories={categories}
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {!loading && !error && pagination && (
        <div style={{ marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          Showing {opportunities.length} of {pagination.total} matching opportunity{pagination.total === 1 ? '' : 'ies'}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Searching Menged opportunities..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchList} />
      ) : (
        <>
          <OpportunityGrid
            opportunities={opportunities}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onResetFilters={handleReset}
          />
          <Pagination pagination={pagination} onPageChange={(p) => handleFilterChange('page', p)} />
        </>
      )}
    </div>
  );
}
