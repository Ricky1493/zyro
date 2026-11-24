import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:7100/api';
export const ASSET_URL = API_BASE_URL.replace('/api', '');

export const getFullAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${ASSET_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach token
api.interceptors.request.use((config) => {
  const isCA = window.location.pathname.startsWith('/ca');
  const customerToken = localStorage.getItem('customerToken');
  const token = isCA 
    ? (localStorage.getItem('caAccessToken') || localStorage.getItem('accessToken'))
    : (customerToken || localStorage.getItem('accessToken') || localStorage.getItem('caAccessToken'));

  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — auto refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const isCA = window.location.pathname.startsWith('/ca');
      const refreshToken = isCA ? localStorage.getItem('caRefreshToken') : localStorage.getItem('refreshToken');
      
      if (refreshToken) {
        try {
          const endpoint = isCA ? '/ca/auth/refresh-token' : '/auth/refresh-token';
          const { data } = await axios.post(`${API_BASE_URL}${endpoint}`, { refreshToken });
          const { accessToken, refreshToken: newRefresh } = data.data;
          
          if (isCA) {
            localStorage.setItem('caAccessToken', accessToken);
            localStorage.setItem('caRefreshToken', newRefresh);
          } else {
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', newRefresh);
          }
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          if (isCA) {
            localStorage.removeItem('caAccessToken');
            localStorage.removeItem('caRefreshToken');
            localStorage.removeItem('caUser');
            window.location.href = '/ca/login';
          } else {
            localStorage.clear();
            window.location.href = '/login';
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
