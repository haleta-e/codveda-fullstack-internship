import { RotateCcw } from 'lucide-react';
import { SearchBar } from './SearchBar';

export function FilterPanel({
  categories = [],
  filters,
  onChange,
  onReset,
}) {
  return (
    <div className="card" style={{ marginBottom: '1.5rem' }}>
      <div className="pill-row" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className={`pill-btn ${!filters.type ? 'active' : ''}`}
          onClick={() => onChange('type', '')}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`pill-btn ${filters.type === cat.name ? 'active' : ''}`}
            onClick={() => onChange('type', filters.type === cat.name ? '' : cat.name)}
          >
            {cat.name}
            {typeof cat.active_opportunities_count === 'number' && ` (${cat.active_opportunities_count})`}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '0.75rem',
          alignItems: 'end',
        }}
      >
        <SearchBar value={filters.search} onChange={(val) => onChange('search', val)} />

        <div>
          <label className="form-label" htmlFor="filter-field">Academic Field</label>
          <input
            id="filter-field"
            type="text"
            className="form-input"
            placeholder="e.g. Software, AI..."
            value={filters.field}
            onChange={(e) => onChange('field', e.target.value)}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="filter-location">Location</label>
          <input
            id="filter-location"
            type="text"
            className="form-input"
            placeholder="e.g. Addis Ababa, Remote"
            value={filters.location}
            onChange={(e) => onChange('location', e.target.value)}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="filter-arrangement">Work Arrangement</label>
          <select
            id="filter-arrangement"
            className="form-select"
            value={filters.work_arrangement}
            onChange={(e) => onChange('work_arrangement', e.target.value)}
          >
            <option value="">All Arrangements</option>
            <option value="On-site">On-site</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

        <div>
          <label className="form-label" htmlFor="filter-deadline">Deadline Before</label>
          <input
            id="filter-deadline"
            type="date"
            className="form-input"
            value={filters.deadline_before}
            onChange={(e) => onChange('deadline_before', e.target.value)}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="filter-sort">Sort By</label>
          <select
            id="filter-sort"
            className="form-select"
            value={filters.sort}
            onChange={(e) => onChange('sort', e.target.value)}
          >
            <option value="recommended">Highly Suggested First</option>
            <option value="newest">Newest Published</option>
            <option value="deadline">Approaching Deadline</option>
            <option value="featured">Featured First</option>
          </select>
        </div>

        <button type="button" className="btn btn-outline" onClick={onReset}>
          <RotateCcw size={15} /> Reset
        </button>
      </div>
    </div>
  );
}
