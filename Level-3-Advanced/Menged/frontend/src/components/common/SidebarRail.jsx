import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  ClipboardList,
  BarChart3,
  Send,
  User,
  ShieldCheck,
  Building2,
  Moon,
  Sun,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';

const STUDENT_LINKS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/opportunities', label: 'Discover', icon: Compass },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/applications', label: 'Tracker', icon: ClipboardList },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/submissions', label: 'Submit & Requests', icon: Send },
  { to: '/profile', label: 'Profile', icon: User },
];

const PROVIDER_LINKS = [
  { to: '/provider', label: 'Partner Portal', icon: Building2 },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Control Center', icon: ShieldCheck },
];

/**
 * Floating vertical icon rail inspired by modern glassmorphism dashboards.
 * Lets authenticated users jump cleanly between dedicated pages without crowding one view.
 */
export function SidebarRail() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!user) return null;

  const links =
    user.role === 'admin'
      ? ADMIN_LINKS
      : user.role === 'opportunity_provider'
      ? PROVIDER_LINKS
      : STUDENT_LINKS;

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.');
    navigate('/');
  };

  return (
    <aside className="sidebar-rail" aria-label="Workspace Quick Navigation">
      <div className="sidebar-rail-brand" title="Menged Workspace">
        <img src="/assets/logo.png" alt="Menged" className="sidebar-rail-logo" />
      </div>

      <nav className="sidebar-rail-nav">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-rail-item ${isActive ? 'active' : ''}`}
              aria-label={item.label}
            >
              <Icon size={19} />
              <span className="sidebar-rail-tooltip">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-rail-footer">
        <button
          type="button"
          className="sidebar-rail-item"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          <span className="sidebar-rail-tooltip">
            {theme === 'light' ? 'Night Mode' : 'Light Mode'}
          </span>
        </button>

        <button
          type="button"
          className="sidebar-rail-item"
          onClick={handleLogout}
          aria-label="Logout"
        >
          <LogOut size={18} />
          <span className="sidebar-rail-tooltip">Logout</span>
        </button>
      </div>
    </aside>
  );
}
