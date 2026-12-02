import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ApplicationAnalyticsPanel } from '../components/dashboard/ApplicationAnalyticsPanel';

/**
 * Dedicated Outcome & Time-Perspective Analytics Page.
 * Keeps the main Dashboard and Tracker pages clean and uncluttered.
 */
export function AnalyticsPage() {
  return (
    <div className="container section" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <span className="badge badge-emerald">Career Insights</span>
          <h1 style={{ marginTop: '0.35rem', marginBottom: '0.25rem' }}>Application Outcome & Time Analytics</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Review how many opportunities you applied to, passed stages, got accepted, or were rejected over time.
          </p>
        </div>
        <Link to="/applications" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Tracker
        </Link>
      </div>

      <ApplicationAnalyticsPanel />
    </div>
  );
}
