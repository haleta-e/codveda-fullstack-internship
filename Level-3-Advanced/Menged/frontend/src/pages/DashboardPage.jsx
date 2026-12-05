import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ClipboardList, UserCheck, Send, Sparkles, BarChart3 } from 'lucide-react';
import { applicationService, savedService, userService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MengedAvatar } from '../components/common/MengedAvatar';
import { StatsCard } from '../components/dashboard/StatsCard';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [savedList, setSavedList] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [profRes, recRes, savedRes, appRes] = await Promise.all([
          userService.getProfile(),
          userService.getRecommendations(),
          savedService.list(),
          applicationService.list(),
        ]);
        if (!active) return;
        setProfile(profRes.data);
        setRecommendations(recRes.data || []);
        setSavedList(savedRes.data || []);
        setApplications(appRes.data || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="container section"><LoadingSpinner label="Loading your workspace..." /></div>;
  if (error) return <div className="container section"><ErrorMessage message={error} /></div>;

  const savedIds = new Set(savedList.map((s) => s.id));
  const acceptedCount = applications.filter((a) => a.status === 'Accepted').length;
  const activeAppsCount = applications.filter((a) => ['Applied', 'Assessment', 'Interview'].includes(a.status)).length;
  const avatarMood = acceptedCount > 0 ? 'grow' : activeAppsCount > 0 ? 'track' : 'discover';

  const handleToggleSave = async (opportunityId, isSaved) => {
    try {
      if (isSaved) {
        await savedService.remove(opportunityId);
        setSavedList((prev) => prev.filter((item) => item.id !== opportunityId));
        showToast('Removed from saved opportunities.');
      } else {
        await savedService.save(opportunityId);
        const refreshed = await savedService.list();
        setSavedList(refreshed.data || []);
        showToast('Saved opportunity!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container section" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Clean Overview Header */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <span className="badge badge-emerald">Student Workspace</span>
          <h1 style={{ marginTop: '0.45rem', marginBottom: '0.35rem' }}>Welcome back, {user?.name}!</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            {profile?.academic_field
              ? `Tailored for ${profile.academic_field}${profile.university ? ` · ${profile.university}` : ''}.`
              : 'Complete your academic profile to sharpen your recommended opportunities.'}
          </p>

          <div style={{ maxWidth: 420, marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.3rem', fontWeight: 600 }}>
              <span>Profile Completion</span>
              <span>{profile?.profile_completion ?? 0}%</span>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: 'var(--color-subtle-grey)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${profile?.profile_completion ?? 0}%`,
                  height: '100%',
                  background: 'var(--color-vibrant-emerald)',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <Link to="/opportunities" className="btn btn-primary btn-sm">Discover Opportunities</Link>
            <Link to="/applications" className="btn btn-outline btn-sm"><ClipboardList size={15} /> Tracker ({applications.length})</Link>
            <Link to="/analytics" className="btn btn-outline btn-sm"><BarChart3 size={15} /> Outcome Analytics</Link>
            <Link to="/profile" className="btn btn-outline btn-sm"><UserCheck size={15} /> Edit Profile</Link>
          </div>
        </div>

        <MengedAvatar
          variant={profile?.avatar_style || user?.avatar_style || 'female'}
          mood={avatarMood}
          message={
            acceptedCount > 0
              ? `Congrats! ${acceptedCount} accepted offer(s)!`
              : activeAppsCount > 0
              ? `${activeAppsCount} active application(s) in progress.`
              : 'Explore new matches tailored to your profile.'
          }
          size={140}
        />
      </div>

      {/* Quick Summary KPI Row (Glassmorphism StatsCards) */}
      <div className="grid-4">
        <Link to="/saved" style={{ textDecoration: 'none', color: 'inherit' }}>
          <StatsCard
            title="Saved Listings"
            value={savedList.length}
            subtitle="Bookmarked opportunities"
            icon={Bookmark}
            accentColor="var(--color-vibrant-emerald)"
          />
        </Link>

        <Link to="/applications" style={{ textDecoration: 'none', color: 'inherit' }}>
          <StatsCard
            title="Active Applications"
            value={activeAppsCount}
            subtitle="In-progress pipeline"
            icon={ClipboardList}
            accentColor="#3B82F6"
          />
        </Link>

        <Link to="/analytics" style={{ textDecoration: 'none', color: 'inherit' }}>
          <StatsCard
            title="Accepted Offers"
            value={acceptedCount}
            progress={profile?.profile_completion ?? 0}
            icon={BarChart3}
            accentColor="var(--color-accent-gold)"
          />
        </Link>

        <Link to="/submissions" style={{ textDecoration: 'none', color: 'inherit' }}>
          <StatsCard
            title="Contribute"
            value="Submit"
            change="Suggest or Request"
            icon={Send}
            accentColor="var(--color-vibrant-emerald)"
          />
        </Link>
      </div>

      {/* Personalized Recommendations */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <span className="badge badge-gold"><Sparkles size={12} /> Based on Your Profile</span>
            <h2 style={{ marginTop: '0.3rem' }}>Recommended For You</h2>
          </div>
          <Link to="/opportunities" className="btn btn-outline btn-sm">Browse All</Link>
        </div>

        <div className="grid-3">
          {recommendations.slice(0, 3).map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              isSaved={savedIds.has(opp.id)}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
