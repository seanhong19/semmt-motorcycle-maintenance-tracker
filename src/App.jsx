import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell/AppShell';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import LogServicePage from './pages/LogServicePage';
import MotorcycleEditPanel from './pages/MotorcycleEditPanel';
import MotorcyclesPage from './pages/MotorcyclesPage';
import ProfilePage from './pages/ProfilePage';
import ServiceDetailPanel from './pages/ServiceDetailPanel';
import WorkshopEditPanel from './pages/WorkshopEditPanel';
import WorkshopsPage from './pages/WorkshopsPage';

/*
 * One route per screen, as exported.
 *
 * Login and Register sit outside AppShell — their artboards have no navigation
 * chrome at all. Everything else is nested under the shell, which picks the
 * Sidebar / TopBar / BottomTabBar tier.
 *
 * The Edit and Detail routes are nested children rather than component state,
 * so they are deep-linkable and back-button friendly. Each renders as a right
 * rail on desktop and a full screen below it, matching both artboard sets.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/motorcycles" element={<MotorcyclesPage />}>
          <Route path=":id/edit" element={<MotorcycleEditPanel />} />
        </Route>

        <Route path="/workshops" element={<WorkshopsPage />}>
          <Route path=":id/edit" element={<WorkshopEditPanel />} />
        </Route>

        <Route path="/services/new" element={<LogServicePage />} />

        <Route path="/history" element={<HistoryPage />}>
          <Route path=":id" element={<ServiceDetailPanel />} />
        </Route>

        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
