import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, LogOut, ShieldCheck, Building2, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { Modal } from './Modal';
import { NotificationBell } from './NotificationBell';

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoModalOpen, setLogoModalOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.');
    navigate('/');
    setMenuOpen(false);
  };

  const brandTarget = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'opportunity_provider'
      ? '/provider'
      : '/dashboard'
    : '/';

  return (
    <>
      <header className="navbar">
        <div className="container nav-inner">
          {/* Original Level 1 Brand Group with Clickable Logo Lightbox */}
          <div className="brand-group">
            <button
              type="button"
              className="brand-btn"
              onClick={() => setLogoModalOpen(true)}
              title="Click to view full Menged brand emblem"
              aria-label="Open Menged logo preview"
            >
              <div className="brand-logo-badge">
                <img src="/assets/logo.png" alt="Menged Compass Logo" className="brand-logo-img" />
              </div>
            </button>
            <Link to={brandTarget} className="brand-link" onClick={() => setMenuOpen(false)}>
              <div>
                <div className="brand-title">MENGED</div>
                <div className="brand-amharic">መንገድ</div>
              </div>
            </Link>
          </div>

          {/* Role-Separated Navigation Bars */}
          <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main Navigation">
            {!user && (
              <>
                <a href="/#categories" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Categories
                </a>
                <NavLink to="/opportunities" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Discover
                </NavLink>
                <a href="/#how-it-works" className="nav-link" onClick={() => setMenuOpen(false)}>
                  How It Works
                </a>
                <a href="/#why-menged" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Why Menged
                </a>
                <a href="/#submit-section" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Suggest Opportunity
                </a>
              </>
            )}

            {user?.role === 'student' && (
              <>
                <NavLink to="/dashboard" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Overview
                </NavLink>
                <NavLink to="/opportunities" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Discover
                </NavLink>
                <NavLink to="/saved" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Saved
                </NavLink>
                <NavLink to="/applications" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Tracker
                </NavLink>
                <NavLink to="/analytics" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Analytics
                </NavLink>
                <NavLink to="/submissions" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Submit & Requests
                </NavLink>
                <NavLink to="/profile" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Profile
                </NavLink>
              </>
            )}

            {user?.role === 'opportunity_provider' && (
              <NavLink to="/provider" className="nav-link" onClick={() => setMenuOpen(false)}>
                Partner Submissions
              </NavLink>
            )}

            {user?.role === 'admin' && (
              <>
                <NavLink to="/admin" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Admin Control Center
                </NavLink>
                <span className="badge badge-gold" title="Admin sessions auto-lock after 15 minutes of inactivity">
                  Auto-Lock 15m
                </span>
              </>
            )}
          </nav>

          {/* Right Controls */}
          <div className="nav-actions">
            {!user && (
              <span className="api-status-pill" title="Connected to Menged REST API">
                <span className="status-pulse" />
                <span>Live Feed</span>
              </span>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title="Toggle Light / Night Mode"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {user ? (
              <>
                <NotificationBell />
                <Link to={brandTarget} className="btn btn-outline btn-sm" title={user.email}>
                  {user.role === 'admin' ? (
                    <ShieldCheck size={15} />
                  ) : user.role === 'opportunity_provider' ? (
                    <Building2 size={15} />
                  ) : (
                    <User size={15} />
                  )}
                  <span>{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-danger btn-sm"
                  aria-label="Logout"
                  title="Log out and return to landing page"
                >
                  <LogOut size={14} /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Level 1 Logo Lightbox Modal */}
      <Modal isOpen={logoModalOpen} onClose={() => setLogoModalOpen(false)} title="Menged Brand Emblem">
        <div style={{ textAlign: 'center' }}>
          <div className="logo-circle-container">
            <img src="/assets/logo.png" alt="Menged Golden Compass Emblem" className="logo-full-img" />
          </div>
          <h3 style={{ marginBottom: '0.35rem' }}>MENGED (መንገድ)</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            The Golden Compass — Guiding Ethiopian Talent Toward Verified Global & Local Opportunities.
          </p>
        </div>
      </Modal>
    </>
  );
}
