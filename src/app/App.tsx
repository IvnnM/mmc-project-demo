import { lazy, Suspense, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import DeliveriesPage from '../features/deliveries/DeliveriesPage';
import LoginPage from '../features/login/LoginPage';
import OverviewPage from '../features/overview/OverviewPage';
import PackagesPage from '../features/packages/PackagesPage';
import ProjectsPage from '../features/projects/ProjectsPage';
import QrConfirmPage from '../features/qr-confirm/QrConfirmPage';
import Layout from './Layout';
import NotFound from './NotFound';

const QrScanPage = lazy(() => import('../features/qr-scan/QrScanPage'));

function ProtectedLayout() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Layout /> : <Navigate to="/login" replace />;
}

function SuperAdminOnly({ children }: { children: ReactNode }) {
  const { canWrite } = useAuth();
  return canWrite ? <>{children}</> : <Navigate to="/projects" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/confirm" element={<QrConfirmPage />} />

      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/dashboard" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:id/overview" element={<OverviewPage />} />
        <Route path="/projects/:id/packages" element={<PackagesPage />} />
        <Route path="/deliveries" element={<DeliveriesPage />} />
        <Route
          path="/scan"
          element={
            <SuperAdminOnly>
              <Suspense
                fallback={
                  <div className="container-xxl py-5 text-center text-muted">
                    Loading scanner…
                  </div>
                }
              >
                <QrScanPage />
              </Suspense>
            </SuperAdminOnly>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AuthProvider>
  );
}
