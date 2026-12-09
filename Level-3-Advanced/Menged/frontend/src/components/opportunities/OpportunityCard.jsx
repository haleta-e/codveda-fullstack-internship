import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Building2,
  CalendarClock,
  MapPin,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const diffMs = new Date(`${String(dateStr).slice(0, 10)}T23:59:59`) - new Date();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

export function OpportunityCard({ opportunity, isSaved = false, onToggleSave }) {
  const remainingDays = daysUntil(opportunity.deadline);
  const isExpired = opportunity.is_expired || (remainingDays !== null && remainingDays < 0);
  const isClosingSoon = remainingDays !== null && remainingDays >= 0 && remainingDays <= 7;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="card card-interactive"
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            <span className="badge badge-emerald">{opportunity.type}</span>
            {opportunity.is_highly_suggested ? (
              <span
                className="badge badge-gold"
                title={opportunity.match_reasons?.join(', ') || 'Strong profile match'}
                style={{ fontWeight: 700 }}
              >
                <Sparkles size={12} /> Highly Suggested · {opportunity.match_score}%
              </span>
            ) : opportunity.match_score > 0 ? (
              <span className="badge badge-info" title={opportunity.match_reasons?.join(', ')}>
                {opportunity.match_score}% Match
              </span>
            ) : null}
            {opportunity.is_featured && (
              <span className="badge badge-gold">
                <Sparkles size={12} /> Featured
              </span>
            )}
            {opportunity.source_type === 'automated' ? (
              <span className="badge badge-info" title="Collected from a verified automated source">
                <CheckCircle2 size={12} /> Verified Feed
              </span>
            ) : (
              <span className="badge badge-neutral">
                <CheckCircle2 size={12} /> Verified
              </span>
            )}
          </div>

          {onToggleSave && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.86 }}
              onClick={() => onToggleSave(opportunity.id, isSaved)}
              className="icon-btn"
              aria-label={isSaved ? 'Remove from saved opportunities' : 'Save opportunity'}
              title={isSaved ? 'Saved' : 'Save opportunity'}
              style={{
                borderColor: isSaved ? 'var(--color-vibrant-emerald)' : undefined,
                background: isSaved ? 'var(--success-bg)' : undefined,
                color: isSaved ? 'var(--color-vibrant-emerald)' : undefined,
              }}
            >
              <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
            </motion.button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.6rem' }}>
          {opportunity.organization_logo ? (
            <img
              src={opportunity.organization_logo}
              alt={`${opportunity.organization} logo`}
              style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--card-border)' }}
            />
          ) : (
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: 'var(--color-emerald-canvas-alt)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-vibrant-emerald)',
                flexShrink: 0,
              }}
            >
              <Building2 size={18} />
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {opportunity.organization}
            </div>
            {opportunity.field && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{opportunity.field}</div>
            )}
          </div>
        </div>

        <h3 style={{ fontSize: '1.08rem', marginBottom: '0.5rem' }}>
          <Link to={`/opportunities/${opportunity.id}`}>{opportunity.title}</Link>
        </h3>

        <p
          style={{
            color: 'var(--text-muted)',
            fontSize: '0.88rem',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            marginBottom: '0.85rem',
          }}
        >
          {opportunity.description}
        </p>

        {Array.isArray(opportunity.required_skills) && opportunity.required_skills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.75rem' }}>
            {opportunity.required_skills.slice(0, 4).map((skill) => (
              <span key={skill} className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <MapPin size={14} /> {opportunity.location || opportunity.work_arrangement || 'Flexible'}
            {opportunity.work_arrangement && opportunity.work_arrangement !== 'Unspecified'
              ? ` · ${opportunity.work_arrangement}`
              : ''}
          </span>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              color: isExpired ? 'var(--danger-text)' : isClosingSoon ? 'var(--warning-text)' : 'var(--text-muted)',
              fontWeight: isExpired || isClosingSoon ? 700 : 500,
            }}
          >
            <CalendarClock size={14} />
            {!opportunity.deadline
              ? 'Rolling Deadline'
              : isExpired
              ? 'Expired'
              : isClosingSoon
              ? `${remainingDays}d left (${String(opportunity.deadline).slice(0, 10)})`
              : String(opportunity.deadline).slice(0, 10)}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to={`/opportunities/${opportunity.id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
            View Details
          </Link>
          {opportunity.application_url && !isExpired && (
            <a
              href={opportunity.application_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
              title="Open official application page"
            >
              Apply <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
}
