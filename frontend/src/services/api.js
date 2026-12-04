import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('skillmatch_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // No redirigir si el error viene del propio endpoint de login/register.
    // De lo contrario, el formulario nunca puede capturar el error y mostrarlo.
    const isAuthEndpoint = error.config?.url?.includes('/auth/login') ||
                           error.config?.url?.includes('/auth/register');

    const token = localStorage.getItem('skillmatch_token');
    const isMockToken = token?.startsWith('mock-jwt-token-');

    if (error.response?.status === 401 && !isAuthEndpoint && !isMockToken) {
      localStorage.removeItem('skillmatch_token');
      localStorage.removeItem('skillmatch_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
