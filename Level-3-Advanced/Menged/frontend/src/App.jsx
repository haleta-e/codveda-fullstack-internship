import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { Navbar } from './components/common/Navbar';
import { SidebarRail } from './components/common/SidebarRail';
import { Footer } from './components/common/Footer';
import { ScrollToTopButton } from './components/common/ScrollToTopButton';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { ProtectedRoute, PublicOnlyRoute, NonAdminPublicRoute } from './components/common/ProtectedRoute';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const OpportunitiesPage = lazy(() => import('./pages/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage })));
const OpportunityDetailsPage = lazy(() => import('./pages/OpportunityDetailsPage').then((m) => ({ default: m.OpportunityDetailsPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SavedOpportunitiesPage = lazy(() => import('./pages/SavedOpportunitiesPage').then((m) => ({ default: m.SavedOpportunitiesPage })));
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const SubmissionsPage = lazy(() => import('./pages/SubmissionsPage').then((m) => ({ default: m.SubmissionsPage })));
const ProviderPortalPage = lazy(() => import('./pages/ProviderPortalPage').then((m) => ({ default: m.ProviderPortalPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })));

function AppShell() {
  const { user } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <SidebarRail />
      <main style={{ flex: 1 }} className={user ? 'workspace-with-rail' : ''}>
                    <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
                      <Routes>
                        {/* Public Landing & Auth Routes (Redirect logged-in users to their workspace) */}
                        <Route
                          path="/"
                          element={
                            <PublicOnlyRoute>
                              <HomePage />
                            </PublicOnlyRoute>
                          }
                        />
                        <Route
                          path="/login"
                          element={
                            <PublicOnlyRoute>
                              <LoginPage />
                            </PublicOnlyRoute>
                          }
                        />
                        <Route
                          path="/register"
                          element={
                            <PublicOnlyRoute>
                              <RegisterPage />
                            </PublicOnlyRoute>
                          }
                        />
                        <Route
                          path="/admin/login"
                          element={
                            <PublicOnlyRoute>
                              <AdminLoginPage />
                            </PublicOnlyRoute>
                          }
                        />

                        {/* Public & Student Discovery (Admin stays locked inside /admin until logout) */}
                        <Route
                          path="/opportunities"
                          element={
                            <NonAdminPublicRoute>
                              <OpportunitiesPage />
                            </NonAdminPublicRoute>
                          }
                        />
                        <Route
                          path="/opportunities/:id"
                          element={
                            <NonAdminPublicRoute>
                              <OpportunityDetailsPage />
                            </NonAdminPublicRoute>
                          }
                        />

                        {/* Student Workspace */}
                        <Route
                          path="/dashboard"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <DashboardPage />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/profile"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <ProfilePage />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/documents"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <DocumentsPage />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/saved"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <SavedOpportunitiesPage />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/applications"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <ApplicationsPage />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/analytics"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <AnalyticsPage />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/submissions"
                          element={
                            <ProtectedRoute allowedRoles={['student']}>
                              <SubmissionsPage />
                            </ProtectedRoute>
                          }
                        />

                        {/* Strict Opportunity Provider Portal */}
                        <Route
                          path="/provider"
                          element={
                            <ProtectedRoute allowedRoles={['opportunity_provider']}>
                              <ProviderPortalPage />
                            </ProtectedRoute>
                          }
                        />

                        {/* Administrator Control Center */}
                        <Route
                          path="/admin"
                          element={
                            <ProtectedRoute allowedRoles={['admin']}>
                              <AdminDashboardPage />
                            </ProtectedRoute>
                          }
                        />

                        {/* Common Account & Security Settings */}
                        <Route
                          path="/settings"
                          element={
                            <ProtectedRoute allowedRoles={['student', 'opportunity_provider', 'admin']}>
                              <SettingsPage />
                            </ProtectedRoute>
                          }
                        />

                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Suspense>
                  </main>
                  <ScrollToTopButton />
                  <Footer />
                </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
