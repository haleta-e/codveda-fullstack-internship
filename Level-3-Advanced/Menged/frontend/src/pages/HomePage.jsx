import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ShieldCheck, BookmarkCheck, Send, Sparkles, Search, UserPlus, LineChart, CheckSquare } from 'lucide-react';
import { opportunityService } from '../services/api';
import { MengedAvatar } from '../components/common/MengedAvatar';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { SuggestOpportunityForm } from '../components/opportunities/SuggestOpportunityForm';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

/**
 * Public Landing Page (Before Sign-In).
 * Preserves the original Level 1 layout, 3D floating hero cards, Categories, How It Works,
 * Why Menged, and Submit Opportunity sections while integrating Level 2 Featured listings & real stats.
 */
export function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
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
    } catch (err) {
      setError(err.message || 'Unable to load Menged opportunities.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  const heroCards = (featured.length >= 3 ? featured : recent).slice(0, 3);

  return (
    <div>
      {/* SECTION 01: ORIGINAL LEVEL 1 HERO + 3D FLOATING CARDS */}
      <section className="hero-section" id="home">
        <div className="ambient-glow glow-emerald" aria-hidden="true" />
        <div className="ambient-glow glow-gold" aria-hidden="true" />
        <div className="ambient-glow glow-blue" aria-hidden="true" />

        <div className="container hero-container">
          <div>
            <div className="eyebrow-chip">
              <span>✦</span> YOUR NEXT CHAPTER STARTS HERE
            </div>
            <h1 className="l1-hero-title">
              Discover opportunities. <br />
              <span className="hero-title-gradient">Build your future.</span>
            </h1>
            <p className="hero-description">
              Your journey toward something greater begins with the right opportunity. Explore verified
              internships, global scholarships, remote tech roles, fellowships, and training bootcamps
              built for Ethiopian talent.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '2.25rem' }}>
              <Link to="/opportunities" className="btn btn-primary">
                Explore Opportunities <ArrowRight size={17} />
              </Link>
              <Link to="/register" className="btn btn-gold">
                Create Free Account
              </Link>
              <a href="#submit-section" className="btn btn-outline">
                Suggest an Opportunity
              </a>
            </div>

            <div className="hero-metrics">
              <div>
                <div className="metric-value">{stats?.active_opportunities ?? '7+'}</div>
                <div className="metric-label">Active Listings</div>
              </div>
              <div className="metric-divider" />
              <div>
                <div className="metric-value">{stats?.categories_count ?? 9}</div>
                <div className="metric-label">Key Categories</div>
              </div>
              <div className="metric-divider" />
              <div>
                <div className="metric-value">{stats?.partner_organizations ?? '7+'}</div>
                <div className="metric-label">Verified Sources</div>
              </div>
            </div>
          </div>

          {/* Right Column: Original Level 1 3D Floating Cards powered by live DB data */}
          <div>
            <div className="cards-3d-stage">
              <div className="vibrant-float-card card-scholarship-vibrant">
                <div className="vibrant-top-row">
                  <span className="vibrant-tag tag-scholarship">
                    {(heroCards[0]?.type || 'SCHOLARSHIPS').toUpperCase()}
                  </span>
                  <span className="badge badge-gold">Verified</span>
                </div>
                <h4 className="vibrant-title">
                  {heroCards[0]?.title || 'Mastercard Foundation Scholars Program'}
                </h4>
                <p className="vibrant-org">
                  {heroCards[0]?.organization || 'Mastercard Foundation'}
                </p>
                <div className="vibrant-footer">
                  <span className="badge badge-emerald">Applications Open</span>
                  <Link to={heroCards[0] ? `/opportunities/${heroCards[0].id}` : '/opportunities'} style={{ fontWeight: 700, color: 'var(--color-vibrant-emerald)' }}>
                    View →
                  </Link>
                </div>
              </div>

              <div className="vibrant-float-card card-internship-vibrant">
                <div className="vibrant-top-row">
                  <span className="vibrant-tag tag-internship">
                    {(heroCards[1]?.type || 'INTERNSHIPS').toUpperCase()}
                  </span>
                  <span className="badge badge-info">{heroCards[1]?.work_arrangement || 'On-site'}</span>
                </div>
                <h4 className="vibrant-title">
                  {heroCards[1]?.title || 'African Union Internship Programme'}
                </h4>
                <p className="vibrant-org">
                  {heroCards[1]?.organization || 'African Union Commission'}
                </p>
                <div className="vibrant-footer">
                  <span className="badge badge-emerald">Verified Source</span>
                  <Link to={heroCards[1] ? `/opportunities/${heroCards[1].id}` : '/opportunities'} style={{ fontWeight: 700, color: 'var(--color-vibrant-emerald)' }}>
                    View →
                  </Link>
                </div>
              </div>

              <div className="vibrant-float-card card-fellowship-vibrant">
                <div className="vibrant-top-row">
                  <span className="vibrant-tag tag-fellowship">
                    {(heroCards[2]?.type || 'TRAINING').toUpperCase()}
                  </span>
                  <span className="badge badge-gold">Featured</span>
                </div>
                <h4 className="vibrant-title">
                  {heroCards[2]?.title || 'ALX Ethiopia Software Engineering'}
                </h4>
                <p className="vibrant-org">
                  {heroCards[2]?.organization || 'ALX Ethiopia'}
                </p>
                <div className="vibrant-footer">
                  <span className="badge badge-emerald">{heroCards[2]?.location || 'Addis Ababa'}</span>
                  <Link to={heroCards[2] ? `/opportunities/${heroCards[2].id}` : '/opportunities'} style={{ fontWeight: 700, color: 'var(--color-vibrant-emerald)' }}>
                    View →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: OPPORTUNITY CATEGORIES */}
      <section className="section container" id="categories">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-emerald">OPPORTUNITY CATEGORIES</span>
          <h2 style={{ marginTop: '0.5rem', marginBottom: '0.4rem' }}>
            Explore opportunities that move you forward.
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Find opportunities that match your interests, education, and career ambitions.
          </p>
        </div>

        <div className="grid-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/opportunities?type=${encodeURIComponent(cat.name)}`}
              className="card card-interactive"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', minWidth: 0 }}>
                <CategoryIcon icon={cat.icon} />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: '1.04rem', marginBottom: '0.22rem' }}>{cat.name}</h3>
                  <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>{cat.description}</p>
                </div>
              </div>
              <span className="badge badge-emerald">{cat.active_opportunities_count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 03: FEATURED & RECENT OPPORTUNITIES */}
      <section className="section container" id="discover" style={{ paddingTop: '1rem' }}>
        {loading ? (
          <LoadingSpinner label="Loading live opportunities..." />
        ) : error ? (
          <ErrorMessage message={error} onRetry={loadHomeData} />
        ) : (
          <>
            {featured.length > 0 && (
              <div style={{ marginBottom: '3rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <span className="badge badge-gold"><Sparkles size={12} /> Highlighted</span>
                    <h2 style={{ marginTop: '0.35rem' }}>Featured Opportunities</h2>
                  </div>
                  <Link to="/opportunities?featured=true" className="btn btn-outline btn-sm">
                    View All Featured
                  </Link>
                </div>
                <div className="grid-3">
                  {featured.slice(0, 3).map((opp) => (
                    <OpportunityCard key={opp.id} opportunity={opp} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <span className="badge badge-emerald">LIVE OPPORTUNITY DIRECTORY</span>
                  <h2 style={{ marginTop: '0.35rem' }}>Recently Published Opportunities</h2>
                </div>
                <Link to="/opportunities" className="btn btn-primary btn-sm">
                  Search & Filter All ({stats?.active_opportunities ?? recent.length})
                </Link>
              </div>
              <div className="grid-3">
                {recent.slice(0, 6).map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} />
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      {/* SECTION 04: HOW MENGED WORKS */}
      <section className="section container" id="how-it-works">
        <div className="card" style={{ padding: '2rem' }}>
          <div className="how-it-works-grid">
            <MengedAvatar mood="discover" message="Discover → Evaluate → Apply → Track!" size={155} />
            <div>
              <span className="badge badge-emerald">HOW IT WORKS</span>
              <h2 style={{ marginTop: '0.4rem', marginBottom: '1rem' }}>From Discovery to Acceptance in 4 Simple Steps</h2>
              <div className="grid-2">
                <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
                  <Search size={20} color="var(--color-vibrant-emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <h4>1. Discover & Filter</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Filter opportunities by category, academic field, work arrangement, and approaching deadlines.
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
                  <UserPlus size={20} color="var(--color-accent-gold)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <h4>2. Create Your Student Account</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Unlock your private workspace with saved bookmarks and profile-tailored matches.
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
                  <CheckSquare size={20} color="var(--color-vibrant-emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <h4>3. Track Every Opportunity Step</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Move each application from Interested → Preparing → Applied → Interview → Accepted.
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
                  <LineChart size={20} color="#0EA5E9" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <h4>4. Analyze Outcomes Over Time</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Review your success rate and monthly/daily progress on your dedicated Analytics page.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 05: WHY MENGED */}
      <section className="section container" id="why-menged" style={{ paddingTop: '1rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <span className="badge badge-gold">WHY MENGED</span>
          <h2 style={{ marginTop: '0.4rem' }}>Built for Ethiopian Students & Graduates</h2>
        </div>
        <div className="grid-3">
          <div className="card">
            <Compass size={26} color="var(--color-vibrant-emerald)" style={{ marginBottom: '0.6rem' }} />
            <h4>Official Sources Only</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Every published listing retains its official source and direct application link—no fake links.
            </p>
          </div>
          <div className="card">
            <BookmarkCheck size={26} color="var(--color-accent-gold)" style={{ marginBottom: '0.6rem' }} />
            <h4>Structured Career Tracking</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Keep every deadline, note, and application milestone organized in one private dashboard.
            </p>
          </div>
          <div className="card">
            <ShieldCheck size={26} color="var(--color-vibrant-emerald)" style={{ marginBottom: '0.6rem' }} />
            <h4>Admin-Verified Community</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Community suggestions and partner posts are reviewed by administrators before going live.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 06: SUGGEST OPPORTUNITY & ABOUT */}
      <section className="section container" id="submit-section" style={{ paddingTop: '1rem' }}>
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <span className="badge badge-emerald">ABOUT MENGED (መንገድ)</span>
            <h2 style={{ marginTop: '0.5rem', marginBottom: '0.75rem' }}>Bridging Potential & Opportunity</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', marginBottom: '1rem' }}>
              Menged centralizes scholarships, internships, remote tech jobs, fellowships, and training
              programs for Ethiopian students and recent graduates.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.9rem' }}>
              <span><strong>Contact:</strong> contact@menged.et</span>
              <span><strong>Location:</strong> Addis Ababa, Ethiopia</span>
              <span><strong>Partner Organizations:</strong> Have openings to share? <Link to="/register" style={{ color: 'var(--color-vibrant-emerald)', fontWeight: 600 }}>Register as an Opportunity Provider</Link>.</span>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
              <Send size={20} color="var(--color-vibrant-emerald)" />
              <h3>Suggest an Opportunity</h3>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
              Know an open scholarship, internship, or fellowship? Suggest it here for administrator verification.
            </p>
            <SuggestOpportunityForm categories={categories} />
          </div>
        </div>
      </section>
    </div>
  );
}
