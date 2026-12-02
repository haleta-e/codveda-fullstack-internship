import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Compass,
  ShieldCheck,
  TrendingUp,
  Send,
  BookmarkCheck,
  Sparkles,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { opportunityService, savedService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MengedAvatar } from '../components/common/MengedAvatar';
import { JourneyTracker } from '../components/common/JourneyTracker';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { SuggestOpportunityForm } from '../components/opportunities/SuggestOpportunityForm';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHomeData = async () => {
    setLoading(true);
    setError('');
    try {
      const [featRes, recentRes, catRes, statsRes] = await Promise.all([
        opportunityService.featured(),
        opportunityService.list({ limit: 6, sort: 'newest' }),
        opportunityService.categories(),
        opportunityService.stats(),
      ]);
      setFeatured(featRes.data || []);
      setRecent(recentRes.data || []);
      setCategories(catRes.data || []);
      setStats(statsRes.data || null);

      if (user) {
        const savedRes = await savedService.list();
        setSavedIds(new Set((savedRes.data || []).map((item) => item.id)));
      }
    } catch (err) {
      setError(err.message || 'Unable to load Menged opportunities.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomeData();
  }, [user]);

  const handleToggleSave = async (opportunityId, isSaved) => {
    if (!user) {
      showToast('Please log in to save opportunities.', 'warning');
      return;
    }
    try {
      if (isSaved) {
        await savedService.remove(opportunityId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(opportunityId);
          return next;
        });
        showToast('Removed from saved opportunities.');
      } else {
        await savedService.save(opportunityId);
        setSavedIds((prev) => new Set(prev).add(opportunityId));
        showToast('Saved to your opportunity list!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <span className="badge badge-gold" style={{ marginBottom: '0.85rem' }}>
              <Sparkles size={13} /> For Ethiopian Students & Graduates · መንገድ
            </span>
            <h1 className="hero-title">
              Discover Verified <span className="hero-highlight">Opportunities</span>. Build Your Future.
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', marginBottom: '1.5rem', maxWidth: 560 }}>
              Menged brings internships, scholarships, remote jobs, fellowships, and competitions into
              one trusted workspace—complete with personal application tracking and progress analytics.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <Link to="/opportunities" className="btn btn-primary">
                Explore Opportunities <ArrowRight size={16} />
              </Link>
              {user ? (
                <Link to="/dashboard" className="btn btn-outline">
                  Go to My Dashboard
                </Link>
              ) : (
                <Link to="/register" className="btn btn-outline">
                  Create Free Account
                </Link>
              )}
              <a href="#suggest-opportunity" className="btn btn-gold">
                Suggest an Opportunity
              </a>
            </div>
          </motion.div>

          <div className="hero-visual">
            <MengedAvatar
              mood="discover"
              message="Hi! I'm Selam—ready to guide your next career step."
              size={185}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', width: '100%' }}>
              <div className="floating-mini-card">
                <GraduationCap size={20} color="var(--color-vibrant-emerald)" />
                <div>
                  <div style={{ fontWeight: 700 }}>{stats?.active_opportunities ?? '—'} Active</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Verified Listings</div>
                </div>
              </div>
              <div className="floating-mini-card">
                <TrendingUp size={20} color="var(--color-accent-gold)" />
                <div>
                  <div style={{ fontWeight: 700 }}>{stats?.categories_count ?? 9} Categories</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Tailored Pathways</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Statistics */}
      {stats && (
        <section className="container" style={{ marginBottom: '2.5rem' }}>
          <div className="grid-4">
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--color-vibrant-emerald)' }}>
                {stats.active_opportunities}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Active Opportunities</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--color-vibrant-emerald)' }}>
                {stats.partner_organizations}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Organizations</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--color-vibrant-emerald)' }}>
                {stats.categories_count}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Opportunity Categories</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--color-vibrant-emerald)' }}>
                {stats.registered_users}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Registered Learners</div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Journey Tracker */}
      <section className="container" style={{ marginBottom: '3rem' }}>
        <JourneyTracker activeStage="discover" interactive />
      </section>

      {/* Categories */}
      <section className="container" style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2>Browse by Category</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Jump straight to the opportunity track that fits your current goal.
            </p>
          </div>
          <Link to="/opportunities" className="btn btn-outline btn-sm">
            View All Listings
          </Link>
        </div>
        <div className="grid-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/opportunities?type=${encodeURIComponent(cat.name)}`}
              className="card card-interactive"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}
            >
              <div>
                <h4 style={{ marginBottom: '0.25rem' }}>{cat.name}</h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{cat.description}</p>
              </div>
              <span className="badge badge-emerald">{cat.active_opportunities_count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured & Recent Opportunities */}
      <section className="container" style={{ marginBottom: '3.5rem' }}>
        {loading ? (
          <LoadingSpinner label="Loading featured and recent opportunities..." />
        ) : error ? (
          <ErrorMessage message={error} onRetry={loadHomeData} />
        ) : (
          <>
            {featured.length > 0 && (
              <div style={{ marginBottom: '3rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
                  <h2>Featured Opportunities</h2>
                  <Link to="/opportunities?featured=true" className="btn btn-outline btn-sm">
                    See Featured
                  </Link>
                </div>
                <div className="grid-3">
                  {featured.slice(0, 3).map((opp) => (
                    <OpportunityCard
                      key={opp.id}
                      opportunity={opp}
                      isSaved={savedIds.has(opp.id)}
                      onToggleSave={handleToggleSave}
                    />
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
                <h2>Recently Published</h2>
                <Link to="/opportunities" className="btn btn-primary btn-sm">
                  Explore Directory
                </Link>
              </div>
              <div className="grid-3">
                {recent.slice(0, 6).map((opp) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    isSaved={savedIds.has(opp.id)}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      {/* How Menged Works & Benefits */}
      <section className="container" style={{ marginBottom: '3.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h2>Why Ethiopian Students Choose Menged</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Built to turn scattered announcements into an organized career pipeline.
          </p>
        </div>
        <div className="grid-3">
          <div className="card">
            <Compass size={26} color="var(--color-vibrant-emerald)" style={{ marginBottom: '0.65rem' }} />
            <h4 style={{ marginBottom: '0.35rem' }}>Verified & Centralized</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Every opportunity preserves official sources and application links, filtered for active deadlines.
            </p>
          </div>
          <div className="card">
            <BookmarkCheck size={26} color="var(--color-accent-gold)" style={{ marginBottom: '0.65rem' }} />
            <h4 style={{ marginBottom: '0.35rem' }}>8-Stage Application Tracker</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Track progress from Interested to Accepted and visualize your application outcomes over time.
            </p>
          </div>
          <div className="card">
            <ShieldCheck size={26} color="var(--color-vibrant-emerald)" style={{ marginBottom: '0.65rem' }} />
            <h4 style={{ marginBottom: '0.35rem' }}>Community Driven</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Suggest opportunities right from the landing page or request missing fields so admins source what you need.
            </p>
          </div>
        </div>
      </section>

      {/* About & Public Suggest an Opportunity */}
      <section id="suggest-opportunity" className="container" style={{ marginBottom: '3rem' }}>
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <span className="badge badge-emerald" style={{ marginBottom: '0.6rem' }}>About Menged</span>
            <h2 style={{ marginBottom: '0.75rem' }}>Bridging Potential & Opportunity</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.94rem' }}>
              Menged (meaning &ldquo;path&rdquo; or &ldquo;road&rdquo; in Amharic) exists so talented Ethiopian
              university students and graduates never miss a scholarship, internship, or remote career
              opening because it was buried in scattered channels.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
              <span><strong>Contact Email:</strong> contact@menged.et</span>
              <span><strong>Hub:</strong> Addis Ababa, Ethiopia</span>
              <span><strong>Moderation:</strong> All community suggestions are verified by an administrator before publishing.</span>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Send size={20} color="var(--color-vibrant-emerald)" />
              <h3>Suggest an Opportunity</h3>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
              Know an open internship, scholarship, or training program? Share it with the community—our
              admin team reviews every suggestion before publishing.
            </p>
            <SuggestOpportunityForm categories={categories} />
          </div>
        </div>
      </section>
    </div>
  );
}
