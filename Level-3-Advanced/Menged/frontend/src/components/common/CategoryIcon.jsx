import {
  Briefcase,
  GraduationCap,
  Laptop,
  Code2,
  Award,
  Trophy,
  Calendar,
  HeartHandshake,
  Compass,
} from 'lucide-react';

const ICON_MAP = {
  briefcase: { Icon: Briefcase, bg: 'var(--success-bg)', color: 'var(--color-vibrant-emerald)' },
  'graduation-cap': { Icon: GraduationCap, bg: 'var(--info-bg)', color: 'var(--info-text)' },
  laptop: { Icon: Laptop, bg: '#F5F3FF', color: '#6D28D9' },
  code: { Icon: Code2, bg: 'var(--warning-bg)', color: 'var(--warning-text)' },
  award: { Icon: Award, bg: '#ECFEFF', color: '#0E7490' },
  trophy: { Icon: Trophy, bg: 'var(--color-gold-light)', color: '#B45309' },
  calendar: { Icon: Calendar, bg: 'var(--info-bg)', color: '#2563EB' },
  heart: { Icon: HeartHandshake, bg: 'var(--danger-bg)', color: 'var(--danger-text)' },
  compass: { Icon: Compass, bg: 'var(--success-bg)', color: 'var(--color-vibrant-emerald)' },
};

export function CategoryIcon({ icon, size = 22 }) {
  const entry = ICON_MAP[icon] || ICON_MAP.compass;
  const Icon = entry.Icon;

  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        background: entry.bg,
        color: entry.color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon size={size} />
    </div>
  );
}
