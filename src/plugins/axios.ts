import axios from 'axios';
import { useAuthStore } from '@/stores/auth';
import { REFRESH_MARGIN_MS, refreshAccessToken, setSessionExpiredHandler } from '@/services/Authentication/session.service';
import type { InternalAxiosRequestConfig } from 'axios';
import { toast } from '@/lib/toast';
import router from '@/router';

type RetriableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Accept-Language': 'id',
    'X-Client-Type': 'web',
  },
});

// Endpoint publik/auth: tidak membawa access token dan tidak memicu refresh saat 401
const PUBLIC_AUTH_PATHS = [
  'v1/auth/login',
  'v1/auth/refresh',
  'v1/auth/social',
  'v1/auth/forgot-password',
  'v1/auth/invitations',
];

const isPublicAuthRequest = (url?: string) =>
  !!url && PUBLIC_AUTH_PATHS.some((path) => url.includes(path));

// Sesi berakhir permanen (refresh token ditolak backend): arahkan ke login sekali saja
setSessionExpiredHandler((message) => {
  toast.error(message || 'Sesi Anda telah berakhir. Silakan masuk kembali.');

  const current = router.currentRoute.value;
  if (current.name !== 'login') {
    router.push({
      name: 'login',
      query: current.meta.requiresAuth ? { redirect: current.fullPath } : undefined,
    });
  }
});

/**
 * Request Interceptor:
 * - Jika access token hampir kedaluwarsa, perbarui lebih dulu (berbagi satu refresh dengan request lain).
 * - Lampirkan access token terbaru.
 */
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const authStore = useAuthStore();

    if (authStore.access_token && !isPublicAuthRequest(config.url)) {
      if (authStore.isTokenExpiringSoon(REFRESH_MARGIN_MS)) {
        try {
          await refreshAccessToken(authStore.access_token);
        } catch {
          // Jika sesi memang berakhir, state sudah dibersihkan; request tetap dikirim dan ditolak 401
        }
      }

      if (authStore.access_token) {
        config.headers.Authorization = `Bearer ${authStore.access_token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor: 401 pada request ber-token -> refresh satu kali (dibagi dengan request lain), lalu ulangi.
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isPublicAuthRequest(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    const authStore = useAuthStore();
    // Tidak ada sesi (sudah logout / sesi berakhir): tidak ada yang bisa di-refresh
    if (!authStore.access_token) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const sentToken = String(originalRequest.headers.Authorization ?? '').replace(/^Bearer\s+/i, '') || null;

    try {
      const newToken = await refreshAccessToken(sentToken);
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export default api;
