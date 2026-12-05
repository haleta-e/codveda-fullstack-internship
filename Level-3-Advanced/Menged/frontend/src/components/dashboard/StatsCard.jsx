import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

/**
 * Glassmorphism KPI StatsCard inspired by modern analytics dashboards.
 */
export function StatsCard({
  title,
  value,
  subtitle,
  change,
  icon: Icon,
  accentColor = 'var(--color-vibrant-emerald)',
  progress,
}) {
  const clampedProgress =
    typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="card glass-card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        padding: '1.25rem 1.35rem',
        backdropFilter: 'blur(12px)',
        border: '1px solid var(--border-color)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
          {Icon && (
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(16, 185, 129, 0.12)',
                color: accentColor,
                flexShrink: 0,
              }}
            >
              <Icon size={17} />
            </span>
          )}
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {title}
          </span>
        </div>

        <div style={{ fontSize: '1.65rem', fontWeight: 800, lineHeight: 1.15 }}>
          {value}
        </div>

        {change && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.2rem',
              marginTop: '0.35rem',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--color-vibrant-emerald)',
            }}
          >
            <ArrowUpRight size={14} />
            <span>{change}</span>
          </div>
        )}

        {subtitle && !change && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            {subtitle}
          </div>
        )}
      </div>

      {clampedProgress !== null && (
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: '50%',
            background: `conic-gradient(${accentColor} ${clampedProgress * 3.6}deg, var(--color-subtle-grey) 0deg)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          aria-label={`${title}: ${clampedProgress}%`}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: 'var(--bg-card)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.72rem',
              fontWeight: 700,
            }}
          >
            {clampedProgress}%
          </div>
        </div>
      )}
    </motion.div>
  );
}
