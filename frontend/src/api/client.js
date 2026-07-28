import axios from 'axios';

export const API_BASE =
  (import.meta.env && import.meta.env.VITE_API_BASE) || 'http://127.0.0.1:8000/api';

const ACCESS_KEY = 'marginalia.access';
const REFRESH_KEY = 'marginalia.refresh';

export const tokens = {
  access: () => localStorage.getItem(ACCESS_KEY),
  refresh: () => localStorage.getItem(REFRESH_KEY),
  save(access, refresh) {
    if (access) localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokens.access();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One refresh at a time; queue everything that failed while it is in flight.
let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const status = error.response && error.response.status;
    const isRefreshCall = String(original.url || '').includes('token/refresh');

    if (status !== 401 || original._retried || isRefreshCall || !tokens.refresh()) {
      return Promise.reject(error);
    }

    original._retried = true;
    if (!refreshing) {
      refreshing = axios
        .post(`${API_BASE}/token/refresh/`, { refresh: tokens.refresh() })
        .then((res) => {
          tokens.save(res.data.access, res.data.refresh);
          return res.data.access;
        })
        .catch((err) => {
          tokens.clear();
          throw err;
        })
        .finally(() => {
          refreshing = null;
        });
    }

    const access = await refreshing;
    original.headers = { ...original.headers, Authorization: `Bearer ${access}` };
    return api(original);
  },
);

// Turn a DRF error body into one readable line.
export function apiMessage(error, fallback = 'Something went wrong. Try again.') {
  const data = error && error.response && error.response.data;
  if (!data) return error && error.message ? error.message : fallback;
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  const first = Object.entries(data)[0];
  if (!first) return fallback;
  const [field, value] = first;
  const text = Array.isArray(value) ? value[0] : String(value);
  return field === 'non_field_errors' ? text : `${field}: ${text}`;
}

// Decode the JWT payload (no verification — the server still enforces access).
export function decodeToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(payload))));
  } catch {
    return {};
  }
}
