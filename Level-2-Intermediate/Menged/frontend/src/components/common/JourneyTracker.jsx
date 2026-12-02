import { useState } from 'react';
import { Compass, SearchCheck, FileCheck2, Send, LineChart, Award } from 'lucide-react';
import { MengedAvatar } from './MengedAvatar';

const STAGES = [
  { key: 'discover', title: 'Discover', desc: 'Explore verified scholarships, internships & remote jobs.', icon: Compass },
  { key: 'evaluate', title: 'Evaluate', desc: 'Check eligibility, skills match, and approaching deadlines.', icon: SearchCheck },
  { key: 'prepare', title: 'Prepare', desc: 'Save listings and tailor your academic profile & CV.', icon: FileCheck2 },
  { key: 'apply', title: 'Apply', desc: 'Submit directly through official application portals.', icon: Send },
  { key: 'track', title: 'Track', desc: 'Monitor every stage from Applied to Interview.', icon: LineChart },
  { key: 'grow', title: 'Grow', desc: 'Review your analytics and turn offers into career growth.', icon: Award },
];

/**
 * Interactive 6-Stage Journey Tracker.
 * Accepts `activeStage` (computed from real user metrics on Dashboard) or lets visitors click stages.
 */
export function JourneyTracker({ activeStage = 'discover', interactive = true, compact = false }) {
  const [selectedStage, setSelectedStage] = useState(activeStage);
  const currentKey = interactive ? selectedStage : activeStage;
  const activeIndex = STAGES.findIndex((s) => s.key === currentKey);

  return (
    <div className="card" style={{ padding: compact ? '1.25rem' : '1.75rem' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: compact ? '1fr' : 'minmax(0, 220px) 1fr',
          gap: '1.5rem',
          alignItems: 'center',
        }}
      >
        {!compact && <MengedAvatar mood={currentKey} size={145} />}

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span className="badge badge-emerald">Your Career Path · መንገድ</span>
              <h3 style={{ marginTop: '0.35rem', fontSize: '1.15rem' }}>
                Stage {activeIndex + 1} of 6: {STAGES[activeIndex]?.title}
              </h3>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {STAGES[activeIndex]?.desc}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
              gap: '0.6rem',
            }}
          >
            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isCurrent = stage.key === currentKey;
              const isCompleted = idx <= activeIndex;

              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => interactive && setSelectedStage(stage.key)}
                  className="card"
                  style={{
                    padding: '0.75rem 0.65rem',
                    cursor: interactive ? 'pointer' : 'default',
                    textAlign: 'left',
                    borderColor: isCurrent ? 'var(--color-vibrant-emerald)' : 'var(--card-border)',
                    background: isCurrent
                      ? 'var(--success-bg)'
                      : isCompleted
                      ? 'var(--color-emerald-canvas-alt)'
                      : 'var(--bg-card)',
                    transform: isCurrent ? 'translateY(-2px)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                    <Icon
                      size={16}
                      color={isCompleted ? 'var(--color-vibrant-emerald)' : 'var(--text-muted)'}
                    />
                    <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>{stage.title}</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Step {idx + 1}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
