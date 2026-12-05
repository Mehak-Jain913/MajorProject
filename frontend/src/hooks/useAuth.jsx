import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { ROLES } from '../constants/roles';

const AUTH_STORAGE_KEY = 'buildops_auth_session';

const AuthContext = createContext({
  user: null,
  role: ROLES.ADMIN,
  isAuthenticated: false,
  isLoading: true,
  login: async () => ({ success: false }),
  logout: () => {},
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(ROLES.ADMIN);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initSession = async () => {
      try {
        const storedLocal = localStorage.getItem(AUTH_STORAGE_KEY);
        const storedSession = sessionStorage.getItem(AUTH_STORAGE_KEY);
        const rawData = storedLocal || storedSession;

        if (!rawData) {
          return;
        }

        const parsed = JSON.parse(rawData);
        if (!parsed?.token) {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          sessionStorage.removeItem(AUTH_STORAGE_KEY);
          return;
        }

        // Verify stored JWT against the Express backend
        const res = await apiClient.get('/auth/me');
        if (res?.success && res.user) {
          setUser({ ...res.user, token: parsed.token });
          setRole(res.user.role || ROLES.ADMIN);
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          sessionStorage.removeItem(AUTH_STORAGE_KEY);
        }
      } catch (err) {
        // Clear invalid or expired session tokens (e.g. legacy mock tokens)
        if (err?.status === 401) {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          sessionStorage.removeItem(AUTH_STORAGE_KEY);
        } else {
          console.warn('Failed to verify authentication session:', err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initSession();
  }, []);

  const login = async (email, password, rememberMe = false) => {
    try {
      const res = await apiClient.post('/auth/login', { email, password });

      if (res?.success && res.user && res.token) {
        const authenticatedUser = { ...res.user, token: res.token };
        const authData = {
          user: authenticatedUser,
          token: res.token,
          loginAt: new Date().toISOString(),
        };

        const storage = rememberMe ? localStorage : sessionStorage;
        localStorage.removeItem(AUTH_STORAGE_KEY);
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
        storage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));

        setUser(authenticatedUser);
        setRole(authenticatedUser.role);
        setIsAuthenticated(true);

        return { success: true, user: authenticatedUser };
      }

      return {
        success: false,
        error: res?.error || 'Unable to sign in. Please check your credentials.',
      };
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Unable to reach authentication server.',
      };
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading,
        login,
        logout,
        setRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
