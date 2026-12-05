import { AlertTriangle } from 'lucide-react';

export function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      className="card"
      role="alert"
      style={{
        background: 'var(--danger-bg)',
        borderColor: 'var(--danger-border)',
        color: 'var(--danger-text)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <AlertTriangle size={20} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}
