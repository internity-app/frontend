import axios from 'axios';
import { authClient } from '@/lib/plugins/authClient';
import { ACCESS_TOKEN_KEY, useAuthStore } from '@/lib/stores/auth';
import type { ApiErrorResponse, ApiResponse } from '@/types/api';
import type { RefreshResponseData } from '@/types/Authentication/Auth';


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
