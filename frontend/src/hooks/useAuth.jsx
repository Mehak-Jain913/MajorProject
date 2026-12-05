import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { apiClient } from '../services/api';
import { ROLES } from '../constants/roles';

const AUTH_STORAGE_KEY = 'buildops_auth_session';

const AuthContext = createContext({
  user: null,
  role: ROLES.ADMIN,
  isAuthenticated: false,
  isLoading: true,
  isLoggingOut: false,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  updateProfile: async () => ({ success: false }),
  changePassword: async () => ({ success: false }),
  logout: () => {},
});

const persistSessionUser = (userObj, token) => {
  const payload = {
    user: { ...userObj, token },
    token,
    loginAt: new Date().toISOString(),
  };
  if (localStorage.getItem(AUTH_STORAGE_KEY)) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
  } else if (sessionStorage.getItem(AUTH_STORAGE_KEY)) {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
  }
};

export const AuthProvider = ({ children }) => {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(ROLES.ADMIN);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
        if (err?.status === 401 || err?.status === 403) {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          sessionStorage.removeItem(AUTH_STORAGE_KEY);
          setUser(null);
          setRole(ROLES.ADMIN);
          setIsAuthenticated(false);
        } else {
          console.warn('Failed to verify authentication session:', err);
          setUser(null);
          setRole(ROLES.ADMIN);
          setIsAuthenticated(false);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initSession();

    const handleStorageSync = (e) => {
      if (e.key === AUTH_STORAGE_KEY && !e.newValue) {
        setUser(null);
        setRole(ROLES.ADMIN);
        setIsAuthenticated(false);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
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
        setRole(authenticatedUser.role || ROLES.ADMIN);
        setIsLoggingOut(false);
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

  const register = async ({ name, email, password, confirmPassword, companyName }) => {
    try {
      const res = await apiClient.post('/auth/register', {
        name,
        email,
        password,
        confirmPassword,
        companyName,
      });

      if (res?.success && res.user) {
        // Do not auto-login or persist session on signup so the user signs in explicitly
        return { success: true, user: res.user };
      }

      return {
        success: false,
        error: res?.error || 'Unable to create account.',
      };
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Unable to reach authentication server.',
      };
    }
  };

  const updateProfile = async (profileUpdates) => {
    try {
      const res = await apiClient.put('/auth/profile', profileUpdates);
      if (res?.success && res.user) {
        const token = user?.token;
        const updatedUser = { ...res.user, token };
        setUser(updatedUser);
        setRole(updatedUser.role || ROLES.ADMIN);
        if (token) {
          persistSessionUser(res.user, token);
        }
        return { success: true, user: updatedUser };
      }
      return { success: false, error: res?.error || 'Failed to update profile.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update profile.' };
    }
  };

  const changePassword = async (passwordPayload) => {
    try {
      const res = await apiClient.put('/auth/password', passwordPayload);
      return {
        success: Boolean(res?.success),
        message: res?.message || 'Password updated successfully.',
        error: res?.error,
      };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update password.' };
    }
  };

  useEffect(() => {
    if (location.pathname === '/' && isLoggingOut) {
      setIsLoggingOut(false);
    }
  }, [location.pathname, isLoggingOut]);

  const logout = () => {
    setIsLoggingOut(true);
    apiClient.post('/auth/logout').catch(() => {});
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
    setRole(ROLES.ADMIN);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading,
        isLoggingOut,
        login,
        register,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
