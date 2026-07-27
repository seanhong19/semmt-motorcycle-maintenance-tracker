import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Spinner from '../../ui/Spinner/Spinner';
import useAuth from '../../../hooks/useAuth';

/*
 * Gate for every authenticated route.
 *
 * While AuthContext is validating a stored token we render a spinner rather
 * than redirecting — otherwise a page refresh would flash the login screen
 * before the session is confirmed.
 */
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session…" />;

  if (!user) {
    // Remember where they were going so login can send them back.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
