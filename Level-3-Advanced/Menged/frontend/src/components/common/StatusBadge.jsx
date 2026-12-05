const STATUS_CLASS_MAP = {
  // Application statuses
  Interested: 'badge-neutral',
  Preparing: 'badge-gold',
  Applied: 'badge-info',
  Assessment: 'badge-info',
  Interview: 'badge-warning',
  Accepted: 'badge-emerald',
  Rejected: 'badge-danger',
  Withdrawn: 'badge-neutral',
  // Submission & request statuses
  Pending: 'badge-gold',
  Approved: 'badge-emerald',
  Open: 'badge-info',
  'In Review': 'badge-gold',
  Fulfilled: 'badge-emerald',
  Closed: 'badge-neutral',
  // Publication statuses
  published: 'badge-emerald',
  archived: 'badge-neutral',
  draft: 'badge-gold',
};

export function StatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
}
