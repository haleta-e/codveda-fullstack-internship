import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { applicationService } from '../../services/api';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorMessage } from '../common/ErrorMessage';

const STATUS_COLORS = {
  Interested: '#64748B',
  Preparing: '#F59E0B',
  Applied: '#3B82F6',
  Assessment: '#8B5CF6',
  Interview: '#0EA5E9',
  Accepted: '#059669',
  Rejected: '#EF4444',
  Withdrawn: '#94A3B8',
};

export function ApplicationAnalyticsPanel() {
  const [range, setRange] = useState('90d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await applicationService.analytics(range);
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [range]);

  if (loading) return <LoadingSpinner label="Loading application analytics..." />;
  if (error) return <ErrorMessage message={error} />;
  if (!data) return null;

  const { summary, status_breakdown, timeline } = data;

  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <span className="badge badge-emerald">Personal Performance Analytics</span>
          <h3 style={{ marginTop: '0.35rem' }}>Application Outcomes & Time-Perspective Insights</h3>
        </div>

        <div className="pill-row">
          {[
            { key: '30d', label: 'Last 30 Days' },
            { key: '90d', label: 'Last 3 Months' },
            { key: 'all', label: 'All Time' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`pill-btn ${range === opt.key ? 'active' : ''}`}
              onClick={() => setRange(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4">
        <div className="card" style={{ padding: '1rem', background: 'var(--bg-page)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Tracked</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{summary.total_tracked}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {summary.preparing_count} preparing · {summary.applied_count} applied
          </div>
        </div>

        <div className="card" style={{ padding: '1rem', background: 'var(--bg-page)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Passed to Next Stage</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0EA5E9' }}>
            {summary.passed_stage_count}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Assessment & Interview</div>
        </div>

        <div className="card" style={{ padding: '1rem', background: 'var(--bg-page)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Successful (Accepted)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669' }}>
            {summary.accepted_count}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Success rate (closed): {summary.success_rate}%
          </div>
        </div>

        <div className="card" style={{ padding: '1rem', background: 'var(--bg-page)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rejected / Withdrawn</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#EF4444' }}>
            {summary.rejected_count + summary.withdrawn_count}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {summary.rejected_count} rejected · {summary.withdrawn_count} withdrawn
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2">
        <div className="card" style={{ padding: '1rem' }}>
          <h4 style={{ marginBottom: '0.75rem', fontSize: '0.96rem' }}>
            Activity & Outcomes Over Time ({range === '30d' ? 'Daily' : 'Monthly'})
          </h4>
          {timeline.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '2rem 0', textAlign: 'center' }}>
              Start tracking applications to see your progress over time.
            </p>
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="applied" name="Applied" stackId="a" fill="#3B82F6" />
                  <Bar dataKey="passed_stages" name="Passed Stages" stackId="a" fill="#0EA5E9" />
                  <Bar dataKey="accepted" name="Accepted" stackId="a" fill="#059669" />
                  <Bar dataKey="failed_or_withdrawn" name="Rejected/Withdrawn" stackId="a" fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: '1rem' }}>
          <h4 style={{ marginBottom: '0.75rem', fontSize: '0.96rem' }}>
            Current Distribution by Status
          </h4>
          {status_breakdown.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '2rem 0', textAlign: 'center' }}>
              No application statuses recorded yet.
            </p>
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={status_breakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {status_breakdown.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#64748B'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
