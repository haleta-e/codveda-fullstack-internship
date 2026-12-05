import { motion } from 'framer-motion';
import { Compass, Cpu, Terminal, Rocket, Activity, Trophy } from 'lucide-react';

const MOOD_META = {
  discover: {
    label: 'Scanning global tech & career feeds...',
    badge: 'EXPLORE',
    accent: '#059669',
    glow: '#34D399',
    Icon: Compass,
    screenText: '</>',
  },
  evaluate: {
    label: 'Analyzing eligibility & skill match...',
    badge: 'ANALYZE',
    accent: '#0EA5E9',
    glow: '#38BDF8',
    Icon: Cpu,
    screenText: '{ %}',
  },
  prepare: {
    label: 'Compiling your profile & CV stack...',
    badge: 'BUILD',
    accent: '#F59E0B',
    glow: '#FBBF24',
    Icon: Terminal,
    screenText: '$ git',
  },
  apply: {
    label: 'Deploying application to portal!',
    badge: 'LAUNCH',
    accent: '#10B981',
    glow: '#6EE7B7',
    Icon: Rocket,
    screenText: '201 OK',
  },
  track: {
    label: 'Monitoring live pipeline telemetry.',
    badge: 'TRACK',
    accent: '#8B5CF6',
    glow: '#A78BFA',
    Icon: Activity,
    screenText: 'LIVE',
  },
  grow: {
    label: 'Offer unlocked! Leveling up.',
    badge: 'GROW',
    accent: '#F59E0B',
    glow: '#FDE68A',
    Icon: Trophy,
    screenText: '★ WIN',
  },
};

/**
 * Technology-themed 2D Menged Tech Navigator Avatar.
 * Supports `variant="female"` or `variant="male"` with studio headphones,
 * smart glasses, circuit HUD rings, and a stage-reactive holographic terminal.
 */
export function MengedAvatar({
  variant = 'female',
  mood = 'discover',
  message,
  size = 165,
  showBubble = true,
}) {
  const meta = MOOD_META[mood] || MOOD_META.discover;
  const caption = message || meta.label;
  const BadgeIcon = meta.Icon;
  const isMale = variant === 'male';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
      <motion.div
        key={`${variant}-${mood}`}
        initial={{ scale: 0.94, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1, y: [0, -5, 0] }}
        transition={{ duration: 0.45, y: { repeat: Infinity, duration: 3.6, ease: 'easeInOut' } }}
        style={{ width: size, height: size, position: 'relative' }}
      >
        <svg
          viewBox="0 0 220 220"
          width="100%"
          height="100%"
          role="img"
          aria-label={`Menged ${variant} tech guide: ${caption}`}
        >
          <defs>
            <radialGradient id={`hudBg-${variant}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={meta.glow} stopOpacity="0.28" />
              <stop offset="100%" stopColor="#064E3B" stopOpacity="0.06" />
            </radialGradient>
            <linearGradient id={`hoodieGrad-${variant}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>

          {/* Outer Circuit HUD Rings */}
          <circle cx="110" cy="110" r="98" fill={`url(#hudBg-${variant})`} />
          <circle
            cx="110"
            cy="110"
            r="90"
            fill="none"
            stroke={meta.accent}
            strokeWidth="2"
            strokeDasharray="12 8 4 8"
            opacity="0.7"
          />
          <circle cx="110" cy="110" r="78" fill="none" stroke="#F59E0B" strokeWidth="1.2" opacity="0.35" />

          {/* Circuit Nodes */}
          <circle cx="24" cy="90" r="4" fill={meta.glow} />
          <line x1="28" y1="90" x2="45" y2="90" stroke={meta.glow} strokeWidth="1.8" opacity="0.65" />
          <circle cx="196" cy="82" r="4" fill="#F59E0B" />
          <line x1="175" y1="82" x2="192" y2="82" stroke="#F59E0B" strokeWidth="1.8" opacity="0.65" />

          {/* Female long back hair layer */}
          {!isMale && (
            <>
              <circle cx="110" cy="44" r="17" fill="#0F172A" />
              <path d="M 68 76 C 64 115, 70 138, 78 148 L 142 148 C 150 138, 156 115, 152 76 Z" fill="#0F172A" />
            </>
          )}

          {/* Tech Hoodie Shoulders */}
          <path d="M 48 186 C 54 140, 166 140, 172 186 Z" fill={`url(#hoodieGrad-${variant})`} />
          <path d="M 86 144 L 110 164 L 134 144" fill="none" stroke={meta.glow} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="110" cy="164" r="4.5" fill="#F59E0B" />

          {/* Headphone Band */}
          <path d="M 64 92 C 64 38, 156 38, 156 92" fill="none" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
          <path d="M 68 88 C 68 44, 152 44, 152 88" fill="none" stroke={meta.accent} strokeWidth="2.2" strokeLinecap="round" />

          {/* Neck & Head */}
          <rect x="98" y="118" width="24" height="22" rx="8" fill="#8D5524" />
          <ellipse cx="110" cy="88" rx={isMale ? 34 : 32} ry="37" fill="#9C6130" />

          {/* Hair Top (Distinct Female vs Male style) */}
          {isMale ? (
            <>
              <path d="M 75 78 C 75 46, 145 46, 145 78 C 136 60, 84 60, 75 78 Z" fill="#0F172A" />
              {/* Subtle clean beard / jawline accent */}
              <path d="M 84 104 Q 110 128 136 104 Q 132 121 110 124 Q 88 121 84 104 Z" fill="#0F172A" opacity="0.65" />
            </>
          ) : (
            <>
              <path d="M 74 82 C 74 44, 146 44, 146 82 C 132 58, 92 60, 74 82 Z" fill="#0F172A" />
              {/* Subtle gold stud earrings */}
              <circle cx="77" cy="103" r="2.8" fill="#F59E0B" />
              <circle cx="143" cy="103" r="2.8" fill="#F59E0B" />
            </>
          )}

          {/* Over-Ear Studio Headphones */}
          <rect x="64" y="76" width="13" height="28" rx="6" fill="#0F172A" stroke={meta.accent} strokeWidth="2" />
          <rect x="143" y="76" width="13" height="28" rx="6" fill="#0F172A" stroke={meta.accent} strokeWidth="2" />

          {/* Smart Tech Glasses */}
          <rect x="81" y="77" width="24" height="16" rx="5" fill="#0B132B" fillOpacity="0.82" stroke={meta.glow} strokeWidth="2.2" />
          <rect x="115" y="77" width="24" height="16" rx="5" fill="#0B132B" fillOpacity="0.82" stroke={meta.glow} strokeWidth="2.2" />
          <line x1="105" y1="84" x2="115" y2="84" stroke={meta.glow} strokeWidth="2.2" />
          <line x1="86" y1="82" x2="94" y2="82" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />
          <line x1="120" y1="82" x2="128" y2="82" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />

          {/* Confident Smile */}
          <path d="M 99 106 Q 110 113 121 106" stroke="#3B1D0A" strokeWidth="2.8" fill="none" strokeLinecap="round" />

          {/* Floating Holographic Laptop / Terminal Screen */}
          <g transform="translate(132, 132)">
            <rect x="0" y="0" width="58" height="38" rx="7" fill="#0B132B" stroke={meta.glow} strokeWidth="2.2" />
            <circle cx="9" cy="8" r="2" fill="#EF4444" />
            <circle cx="15" cy="8" r="2" fill="#F59E0B" />
            <circle cx="21" cy="8" r="2" fill="#10B981" />
            <text
              x="29"
              y="26"
              textAnchor="middle"
              fill={meta.glow}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="700"
            >
              {meta.screenText}
            </text>
          </g>
        </svg>

        {/* Tech Stage Chip */}
        <div
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            background: 'var(--bg-card)',
            border: `1.5px solid ${meta.accent}`,
            borderRadius: '999px',
            padding: '0.2rem 0.55rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: '0.68rem',
            fontWeight: 800,
            color: meta.accent,
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <BadgeIcon size={12} /> {meta.badge}
        </div>
      </motion.div>

      {showBubble && (
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--card-border)',
            borderRadius: '999px',
            padding: '0.45rem 1rem',
            fontSize: '0.84rem',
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
