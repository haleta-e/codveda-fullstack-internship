import { motion } from 'framer-motion';

const MOOD_META = {
  discover: {
    label: 'Scanning new horizons for you!',
    accessory: 'compass',
    accent: '#059669',
    smile: 'M 92 98 Q 100 105 108 98',
  },
  evaluate: {
    label: 'Checking eligibility & deadlines carefully.',
    accessory: 'magnifier',
    accent: '#0EA5E9',
    smile: 'M 93 99 Q 100 102 107 99',
  },
  prepare: {
    label: 'Sharpening your CV, skills & story!',
    accessory: 'notebook',
    accent: '#F59E0B',
    smile: 'M 91 97 Q 100 106 109 97',
  },
  apply: {
    label: 'Submitting with confidence!',
    accessory: 'paperplane',
    accent: '#059669',
    smile: 'M 90 96 Q 100 108 110 96',
  },
  track: {
    label: 'Every milestone is organized in one place.',
    accessory: 'checklist',
    accent: '#8B5CF6',
    smile: 'M 92 97 Q 100 105 108 97',
  },
  grow: {
    label: 'Celebrating your progress and next win!',
    accessory: 'star',
    accent: '#F59E0B',
    smile: 'M 89 95 Q 100 109 111 95',
  },
};

/**
 * Consistent 2D illustrated Ethiopian student avatar ("Selam") with purposeful stage poses
 * across Discover -> Evaluate -> Prepare -> Apply -> Track -> Grow.
 */
export function MengedAvatar({ mood = 'discover', message, size = 160, showBubble = true }) {
  const meta = MOOD_META[mood] || MOOD_META.discover;
  const caption = message || meta.label;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
      <motion.div
        key={mood}
        initial={{ scale: 0.94, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1, y: [0, -5, 0] }}
        transition={{ duration: 0.45, y: { repeat: Infinity, duration: 3.4, ease: 'easeInOut' } }}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label={`Menged student guide: ${caption}`}>
          {/* Soft Emerald Glow Backdrop */}
          <circle cx="100" cy="100" r="88" fill="#D1FAE5" opacity="0.55" />
          <circle cx="100" cy="100" r="76" fill="none" stroke={meta.accent} strokeWidth="3" strokeDasharray="8 6" />

          {/* Shoulders / Graduation-ready Emerald Jacket */}
          <path d="M 48 175 C 52 135, 148 135, 152 175 Z" fill="#064E3B" />
          <path d="M 80 142 L 100 165 L 120 142" fill="#F59E0B" />
          <circle cx="100" cy="166" r="4" fill="#FFFFFF" />

          {/* Neck & Head */}
          <rect x="90" y="114" width="20" height="22" rx="8" fill="#8D5524" />
          <ellipse cx="100" cy="84" rx="34" ry="38" fill="#9C6130" />

          {/* Hair */}
          <path d="M 65 78 C 64 42, 136 42, 135 78 C 128 58, 72 58, 65 78 Z" fill="#1E293B" />
          <circle cx="100" cy="46" r="14" fill="#1E293B" />

          {/* Expressive Eyes & Eyebrows */}
          <circle cx="87" cy="82" r="4.2" fill="#0B132B" />
          <circle cx="113" cy="82" r="4.2" fill="#0B132B" />
          <circle cx="88.5" cy="80.5" r="1.4" fill="#FFFFFF" />
          <circle cx="114.5" cy="80.5" r="1.4" fill="#FFFFFF" />
          <path d="M 80 73 Q 87 70 93 73" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M 107 73 Q 113 70 120 73" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />

          {/* Smile */}
          <path d={meta.smile} stroke="#3B1D0A" strokeWidth="3" fill="none" strokeLinecap="round" />

          {/* Stage-specific Prop */}
          {meta.accessory === 'compass' && (
            <g transform="translate(136, 118)">
              <circle cx="18" cy="18" r="16" fill="#FFFFFF" stroke="#059669" strokeWidth="3" />
              <polygon points="18,6 22,18 18,30 14,18" fill="#F59E0B" />
            </g>
          )}
          {meta.accessory === 'magnifier' && (
            <g transform="translate(134, 114)">
              <circle cx="16" cy="16" r="13" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth="3.5" />
              <line x1="25" y1="25" x2="36" y2="36" stroke="#0B132B" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
          {meta.accessory === 'notebook' && (
            <g transform="translate(134, 116)">
              <rect x="4" y="2" width="26" height="32" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
              <line x1="10" y1="11" x2="24" y2="11" stroke="#064E3B" strokeWidth="2.2" />
              <line x1="10" y1="18" x2="24" y2="18" stroke="#064E3B" strokeWidth="2.2" />
              <line x1="10" y1="25" x2="20" y2="25" stroke="#064E3B" strokeWidth="2.2" />
            </g>
          )}
          {meta.accessory === 'paperplane' && (
            <g transform="translate(132, 112)">
              <polygon points="2,20 34,6 22,34 16,22" fill="#059669" stroke="#FFFFFF" strokeWidth="1.8" />
            </g>
          )}
          {meta.accessory === 'checklist' && (
            <g transform="translate(134, 116)">
              <rect x="4" y="2" width="26" height="32" rx="4" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="2.5" />
              <path d="M 10 13 L 14 17 L 23 9" stroke="#059669" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M 10 24 L 14 28 L 23 20" stroke="#059669" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
          )}
          {meta.accessory === 'star' && (
            <g transform="translate(132, 110)">
              <polygon
                points="18,2 22,12 33,12 24,19 27,30 18,23 9,30 12,19 3,12 14,12"
                fill="#F59E0B"
                stroke="#B45309"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </motion.div>

      {showBubble && (
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--card-border)',
            borderRadius: '999px',
            padding: '0.45rem 1rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--text-main)',
            boxShadow: 'var(--shadow-sm)',
            textAlign: 'center',
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
}
