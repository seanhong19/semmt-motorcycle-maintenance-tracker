import { useCallback, useEffect, useMemo, useState } from 'react';
import api, {
  UNAUTHORIZED_EVENT,
  clearToken,
  getToken,
  setToken,
} from '../lib/api';
import { AuthContext } from './authContext';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  /*
   * Covers the initial "do we have a valid session?" check so the app doesn't
   * flash the login screen before a stored token is validated. Initialised
   * from the token's presence, so when there is no token it starts false and
   * the effect below never has to touch it.
   */
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  // Any 401 from any request logs the app out from one place.
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Validate an existing token on boot.
  useEffect(() => {
    if (!getToken()) return undefined;

    let cancelled = false;
    api
      .get('/auth/me')
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) clearToken();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (userEmail, password) => {
    const { token, user: me } = await api.post('/auth/login', { userEmail, password });
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const register = useCallback(async (payload) => {
    const { token, user: me } = await api.post('/auth/register', payload);
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
