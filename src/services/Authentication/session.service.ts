import axios from 'axios';
import { authClient } from '@/plugins/authClient';
import { ACCESS_TOKEN_KEY, useAuthStore } from '@/stores/auth';
import type { ApiErrorResponse, ApiResponse } from '@/types/api';
import type { RefreshResponseData } from '@/types/Authentication/Auth';

/**
 * Manajemen sesi (refresh access token).
 *
 * Mekanisme backend (AuthController/AuthService):
 * - Access token: Sanctum token, berlaku 15 menit (expires_in = 900).
 * - Refresh token: cookie httpOnly `internity_refresh_token`, SEKALI PAKAI. Setiap refresh menghapus
 *   token lama dan menerbitkan access + refresh token baru (rotasi).
 *
 * Konsekuensinya hanya boleh ada SATU refresh yang berjalan pada satu waktu, termasuk lintas tab.
 * Jika dua refresh berjalan bersamaan, yang kedua memakai token yang sudah dihapus dan mendapat 401.
 * Karena itu:
 * - dalam satu tab, semua pemanggil berbagi satu promise (`refreshPromise`);
 * - lintas tab, refresh diserialisasi dengan Web Locks API dan tab yang menunggu memakai
 *   token hasil refresh tab lain tanpa memanggil API lagi.
 */

const LOCK_NAME = 'internity-auth-refresh';
export const REFRESH_MARGIN_MS = 60_000;

let refreshPromise: Promise<string> | null = null;
let sessionExpiredHandler: ((message?: string) => void) | null = null;
let sessionEnding = false;

export const setSessionExpiredHandler = (handler: (message?: string) => void) => {
  sessionExpiredHandler = handler;
};

const runExclusive = <T>(task: () => Promise<T>): Promise<T> => {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(LOCK_NAME, task);
  }
  return task();
};

const endSession = (message?: string) => {
  const authStore = useAuthStore();
  authStore.clearState();

  if (sessionEnding) return;
  sessionEnding = true;
  sessionExpiredHandler?.(message);
  window.setTimeout(() => {
    sessionEnding = false;
  }, 2000);
};

const requestNewToken = async (): Promise<string> => {
  const authStore = useAuthStore();

  try {
    const response = await authClient.post<ApiResponse<RefreshResponseData>>('v1/auth/refresh', {});
    const { access_token, expires_in } = response.data.data;
    authStore.setAuth(access_token, undefined, expires_in);
    return access_token;
  } catch (error) {
    /**
     * Hanya jawaban "ditolak" dari backend yang mengakhiri sesi.
     * Gangguan jaringan / 5xx tidak boleh melogout user.
     */
    if (axios.isAxiosError<ApiErrorResponse>(error) && (error.response?.status === 401 || error.response?.status === 403)) {
      endSession(error.response.data?.message);
    }
    throw error;
  }
};

export const refreshAccessToken = (staleToken: string | null): Promise<string> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = runExclusive(async () => {
    const authStore = useAuthStore();
    const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);

    if (storedToken && storedToken !== staleToken) {
      authStore.syncFromStorage();
      if (!authStore.isTokenExpiringSoon(REFRESH_MARGIN_MS)) {
        return storedToken;
      }
    }

    return requestNewToken();
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};
