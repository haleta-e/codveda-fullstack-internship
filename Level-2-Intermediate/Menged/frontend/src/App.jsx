import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ProtectedRoute, PublicOnlyRoute, NonAdminPublicRoute } from './components/common/ProtectedRoute';

import { HomePage } from './pages/HomePage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { OpportunityDetailsPage } from './pages/OpportunityDetailsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { SavedOpportunitiesPage } from './pages/SavedOpportunitiesPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SubmissionsPage } from './pages/SubmissionsPage';
import { ProviderPortalPage } from './pages/ProviderPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <Navbar />
                <main style={{ flex: 1 }}>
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

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
                <Footer />
              </div>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
