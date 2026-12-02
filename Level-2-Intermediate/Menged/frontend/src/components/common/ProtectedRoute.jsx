import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

const getRoleHome = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'opportunity_provider') return '/provider';
  return '/dashboard';
};

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner label="Verifying session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return children;
}

/**
 * Redirects already-authenticated users away from the public landing page / auth pages
 * straight into their dedicated role workspace.
 */
export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner label="Loading Menged..." />;
  }

  if (user) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return children;
}

/**
 * Prevents active admin sessions from browsing public pages without explicitly logging out.
 */
export function NonAdminPublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner label="Loading Menged..." />;
  }

  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
