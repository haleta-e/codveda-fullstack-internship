import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, LogOut, LayoutDashboard, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.');
    navigate('/');
    setMenuOpen(false);
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand-link" onClick={() => setMenuOpen(false)}>
          <div className="brand-logo-wrap">
            <img src="/assets/logo.png" alt="Menged Compass Logo" />
          </div>
          <div>
            <div className="brand-title">MENGED</div>
            <div className="brand-amharic">መንገድ</div>
          </div>
        </Link>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main Navigation">
          <NavLink to="/" className="nav-link" onClick={() => setMenuOpen(false)} end>
            Home
          </NavLink>
          <NavLink to="/opportunities" className="nav-link" onClick={() => setMenuOpen(false)}>
            Opportunities
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className="nav-link" onClick={() => setMenuOpen(false)}>
                Dashboard
              </NavLink>
              <NavLink to="/saved" className="nav-link" onClick={() => setMenuOpen(false)}>
                Saved
              </NavLink>
              <NavLink to="/applications" className="nav-link" onClick={() => setMenuOpen(false)}>
                Tracker
              </NavLink>
              <NavLink to="/submissions" className="nav-link" onClick={() => setMenuOpen(false)}>
                Submit & Requests
              </NavLink>
            </>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className="nav-link" onClick={() => setMenuOpen(false)}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title="Toggle theme"
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {user ? (
            <>
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="btn btn-outline btn-sm"
                title={user.email}
              >
                {user.role === 'admin' ? <ShieldCheck size={16} /> : <LayoutDashboard size={16} />}
                <span>{user.name.split(' ')[0]}</span>
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm" aria-label="Logout">
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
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
  );
}
