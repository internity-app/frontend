import axios from 'axios';
import { useAuthStore } from '@/stores/auth';
import { REFRESH_MARGIN_MS, refreshAccessToken, setSessionExpiredHandler } from '@/services/Authentication/session.service';
import type { InternalAxiosRequestConfig } from 'axios';
import { toast } from '@/lib/toast';
import { getSocketId } from '@/lib/realtime';
import { currentLocale } from '@/lib/locale';
import { i18n } from '@/plugins/i18n';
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

const PUBLIC_AUTH_PATHS = [
  'v1/auth/login',
  'v1/auth/refresh',
  'v1/auth/forgot-password',
  'v1/auth/company-invitations',
  'v1/auth/guardian-pairings',
];

/** Login Google bersifat publik, tetapi `social/google/link` dan `unlink` butuh token, jadi hanya jalur persisnya yang dikecualikan. */
const GOOGLE_LOGIN_PATH = /v1\/auth\/social\/google\/?$/;

const isPublicAuthRequest = (url?: string) =>
  !!url && (PUBLIC_AUTH_PATHS.some((path) => url.includes(path)) || GOOGLE_LOGIN_PATH.test(url));

setSessionExpiredHandler((message) => {
  toast.error(message || i18n.global.t('auth.sessionExpired'));

  const current = router.currentRoute.value;
  if (current.name !== 'login') {
    router.push({
      name: 'login',
      query: current.meta.requiresAuth ? { redirect: current.fullPath } : undefined,
    });
  }
});

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const authStore = useAuthStore();

    if (authStore.access_token && !isPublicAuthRequest(config.url)) {
      if (authStore.isTokenExpiringSoon(REFRESH_MARGIN_MS)) {
        try {
          await refreshAccessToken(authStore.access_token);
        } catch {
        }
      }

      if (authStore.access_token) {
        config.headers.Authorization = `Bearer ${authStore.access_token}`;
      }
    }

    config.headers['Accept-Language'] = currentLocale.value;

    const socketId = getSocketId();
    if (socketId) {
      config.headers['X-Socket-ID'] = socketId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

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