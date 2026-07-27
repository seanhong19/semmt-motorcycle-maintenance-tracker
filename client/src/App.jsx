import { Navigate, Route, Routes } from 'react-router-dom';
import useDocumentTitle from './hooks/useDocumentTitle';
import AppShell from './components/layout/AppShell/AppShell';
import ProtectedRoute from './components/layout/ProtectedRoute/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import LogServicePage from './pages/LogServicePage';
import MotorcycleEditPanel from './pages/MotorcycleEditPanel';
import MotorcyclesPage from './pages/MotorcyclesPage';
import ProfilePage from './pages/ProfilePage';
import EditProfilePanel from './pages/profile/EditProfilePanel';
import ChangePasswordPanel from './pages/profile/ChangePasswordPanel';
import NotificationPrefsPanel from './pages/profile/NotificationPrefsPanel';
import ServiceDetailPanel from './pages/ServiceDetailPanel';
import WorkshopEditPanel from './pages/WorkshopEditPanel';
import WorkshopsPage from './pages/WorkshopsPage';

/*
 * One route per screen.
 *
 * Login and Register sit outside the shell — their artboards have no nav
 * chrome. Everything else is behind ProtectedRoute, then AppShell.
 *
 * "new" and "edit" share a panel component; the design defined an Edit Drawer
 * but no create surface and no modal anywhere, so create reuses the drawer
 * rather than inventing a dialog.
 */
export default function App() {
  // Names the browser tab from the current path — see hooks/useDocumentTitle.
  useDocumentTitle();

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />

          <Route path="/motorcycles" element={<MotorcyclesPage />}>
            <Route path="new" element={<MotorcycleEditPanel />} />
            <Route path=":id/edit" element={<MotorcycleEditPanel />} />
          </Route>

          <Route path="/workshops" element={<WorkshopsPage />}>
            <Route path="new" element={<WorkshopEditPanel />} />
            <Route path=":id/edit" element={<WorkshopEditPanel />} />
          </Route>

          <Route path="/services/new" element={<LogServicePage />} />

          <Route path="/history" element={<HistoryPage />}>
            <Route path=":id" element={<ServiceDetailPanel />} />
          </Route>

          <Route path="/profile" element={<ProfilePage />}>
            <Route path="edit" element={<EditProfilePanel />} />
            <Route path="password" element={<ChangePasswordPanel />} />
            <Route path="notifications" element={<NotificationPrefsPanel />} />
          </Route>
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
