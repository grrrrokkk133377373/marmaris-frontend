import axios from 'axios';

// Production'da frontend va API bitta domenda (nginx orqali) — bo'sh = shu origin.
// Developmentda localhost:3000 backend.
export const API_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD ? '' : 'http://localhost:3000');

// Socket.IO uchun: bo'sh bo'lsa joriy origin
export const SOCKET_URL = API_URL || '/';

export const api = axios.create({ baseURL: API_URL + '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && location.pathname !== '/login') {
      localStorage.removeItem('token');
      location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export function errMsg(e: unknown): string {
  const anyE = e as { response?: { data?: { message?: string | string[] } } };
  const m = anyE?.response?.data?.message;
  if (Array.isArray(m)) return m.join(', ');
  return m ?? 'Xatolik yuz berdi';
}
