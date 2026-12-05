const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const AUTH_STORAGE_KEY = 'buildops_auth_session';

/**
 * Retrieves the active JWT token from localStorage or sessionStorage.
 */
export const getStoredToken = () => {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || parsed?.user?.token || null;
  } catch {
    return null;
  }
};

const request = async (method, endpoint, payload) => {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: payload !== undefined ? JSON.stringify(payload) : undefined,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMessage = data?.error || data?.message || `Request failed (${response.status})`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const apiClient = {
  get: (endpoint) => request('GET', endpoint),
  post: (endpoint, payload) => request('POST', endpoint, payload),
  put: (endpoint, payload) => request('PUT', endpoint, payload),
  patch: (endpoint, payload) => request('PATCH', endpoint, payload),
  delete: (endpoint) => request('DELETE', endpoint),
};

/**
 * Serializes async API sync calls so chained optimistic mutations
 * (e.g. createGRN followed immediately by postGRN) execute in strict order.
 */
export const createSyncQueue = () => {
  let chain = Promise.resolve();
  return (fn) => {
    chain = chain.then(fn).catch((err) => {
      console.error('[API Sync Error]', err);
    });
    return chain;
  };
};
