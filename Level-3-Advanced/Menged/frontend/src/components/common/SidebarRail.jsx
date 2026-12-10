import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  ClipboardList,
  BarChart3,
  Send,
  User,
  FileText,
  Building2,
  Users,
  Inbox,
  Briefcase,
  MessageSquarePlus,
  Bot,
  History,
  Settings,
  Moon,
  Sun,
  LogOut,
  PanelLeftOpen,
  X,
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
  { to: '/documents', label: 'My Documents', icon: FileText },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const PROVIDER_LINKS = [
  { to: '/provider', label: 'Partner Portal', icon: Building2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ADMIN_LINKS = [
  { to: '/admin?tab=overview', tab: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { to: '/admin?tab=users', tab: 'users', label: 'User Management', icon: Users },
  { to: '/admin?tab=submissions', tab: 'submissions', label: 'Submissions Queue', icon: Inbox },
  { to: '/admin?tab=opportunities', tab: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { to: '/admin?tab=requests', tab: 'requests', label: 'User Requests', icon: MessageSquarePlus },
  { to: '/admin?tab=analytics', tab: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin?tab=sources', tab: 'sources', label: 'Auto-Collection', icon: Bot },
  { to: '/admin?tab=activity', tab: 'activity', label: 'Activity Log', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/**
 * Floating vertical icon rail for authenticated workspaces.
 */
export function SidebarRail() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;

  const links =
    user.role === 'admin'
      ? ADMIN_LINKS
      : user.role === 'opportunity_provider'
      ? PROVIDER_LINKS
      : STUDENT_LINKS;

  const currentAdminTab = new URLSearchParams(location.search).get('tab') || 'overview';

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.');
    navigate('/');
  };

  return (
    <>
      <button
        type="button"
        className="sidebar-rail-toggle"
        onClick={() => setDrawerOpen((o) => !o)}
        aria-label={drawerOpen ? 'Close workspace menu' : 'Open workspace menu'}
        title="Workspace Menu"
      >
        {drawerOpen ? <X size={19} /> : <PanelLeftOpen size={19} />}
      </button>

      {drawerOpen && (
        <div
          className="sidebar-rail-backdrop"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar-rail ${drawerOpen ? 'drawer-open' : ''}`}
        aria-label="Workspace Quick Navigation"
      >
        <div className="sidebar-rail-brand" title="Menged Workspace">
          <img src="/assets/logo.png" alt="Menged" className="sidebar-rail-logo" />
        </div>

        <nav className="sidebar-rail-nav">
          {links.map((item) => {
            const Icon = item.icon;
            if (user.role === 'admin' && item.tab) {
              const active = location.pathname === '/admin' && currentAdminTab === item.tab;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className={`sidebar-rail-item ${active ? 'active' : ''}`}
                  aria-label={item.label}
                >
                  <Icon size={19} />
                  <span className="sidebar-rail-tooltip">{item.label}</span>
                  <span className="sidebar-rail-drawer-label">{item.label}</span>
                </NavLink>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => `sidebar-rail-item ${isActive ? 'active' : ''}`}
                aria-label={item.label}
              >
                <Icon size={19} />
                <span className="sidebar-rail-tooltip">{item.label}</span>
                <span className="sidebar-rail-drawer-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-rail-footer">
          <button
            type="button"
            className="sidebar-rail-item"
            onClick={() => {
              toggleTheme();
              setDrawerOpen(false);
            }}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            <span className="sidebar-rail-tooltip">
              {theme === 'light' ? 'Night Mode' : 'Light Mode'}
            </span>
            <span className="sidebar-rail-drawer-label">
              {theme === 'light' ? 'Night Mode' : 'Light Mode'}
            </span>
          </button>

          <button
            type="button"
            className="sidebar-rail-item"
            onClick={() => {
              setDrawerOpen(false);
              handleLogout();
            }}
            aria-label="Logout"
          >
            <LogOut size={18} />
            <span className="sidebar-rail-tooltip">Logout</span>
            <span className="sidebar-rail-drawer-label">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
