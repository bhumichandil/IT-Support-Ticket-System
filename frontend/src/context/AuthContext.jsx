import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  registerUnauthorizedHandler,
  setAuthStorage,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setInitializing(false);
      return;
    }
    let active = true;
    api.getMe()
      .then((me) => {
        if (!active) return;
        setUser(me);
        setAuthStorage(token, me);
      })
      .catch(() => {
        if (!active) return;
        logout();
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    const userData = {
      id: res.id,
      name: res.name,
      email: res.email,
      role: res.role,
    };
    setAuthStorage(res.token, userData);
    setToken(res.token);
    setUser(userData);
    return userData;
  }, []);

  const register = useCallback(async (name, email, password) => {
    return api.register({ name, email, password });
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, initializing, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
