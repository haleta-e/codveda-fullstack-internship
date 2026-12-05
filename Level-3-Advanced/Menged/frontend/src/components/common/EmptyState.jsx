import { MengedAvatar } from './MengedAvatar';

export function EmptyState({ title = 'Nothing found yet', description, action }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
      <div style={{ marginBottom: '1rem' }}>
        <MengedAvatar mood="evaluate" size={110} showBubble={false} />
      </div>
      <h3 style={{ marginBottom: '0.4rem' }}>{title}</h3>
      {description && (
        <p style={{ color: 'var(--text-muted)', maxWidth: 460, margin: '0 auto 1.25rem', fontSize: '0.92rem' }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
