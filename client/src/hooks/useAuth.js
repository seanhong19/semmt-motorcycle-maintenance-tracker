import { useContext } from 'react';
import { AuthContext } from '../context/authContext';

/*
 * Separate from AuthContext.jsx so that file exports only components —
 * eslint-plugin-react-refresh warns when a module mixes components with other
 * exports, because it breaks fast refresh.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default useAuth;
