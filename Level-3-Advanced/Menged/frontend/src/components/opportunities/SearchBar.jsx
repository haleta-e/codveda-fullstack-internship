import { Search, X } from 'lucide-react';

export function SearchBar({ value, onChange, placeholder = 'Search title, organization, or keywords...' }) {
  return (
    <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
      <Search
        size={18}
        style={{
          position: 'absolute',
          left: '0.85rem',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-muted)',
        }}
      />
      <input
        type="search"
        className="form-input"
        style={{ paddingLeft: '2.5rem', paddingRight: value ? '2.4rem' : '0.85rem' }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search opportunities"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          style={{
            position: 'absolute',
            right: '0.65rem',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
