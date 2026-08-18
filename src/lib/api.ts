import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "./authToken";
import { useAuthStore } from "@/stores/useAuthStore";
import { ApiErrorResponse } from "@/types";

const API_URL = "/api";

export interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
  headers: {
    "X-Client-Type": "web",
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

interface QueueItem {
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}

let failedQueue: QueueItem[] = [];
let refreshPromise: Promise<void> | null = null;

/**
 * Shared token refresh function.
 * Uses a single in-flight promise so concurrent callers (e.g. app boot & 401 interceptors)
 * deduplicate onto a single physical HTTP request to /v1/auth/refresh.
 */
export async function ensureTokenRefreshed(): Promise<void> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshRes = await api.post("/v1/auth/refresh");
      const newToken = refreshRes.data?.access_token || refreshRes.data?.data?.access_token;
      if (newToken) {
        setAccessToken(newToken);
        useAuthStore.getState().setAccessToken(newToken);
      }
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

const processQueue = (error: AxiosError | Error | null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

// Request Interceptor: Attach Bearer token
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Save token in memory, unwrap envelopes, handle blob errors & token refresh
  api.interceptors.response.use(
  (response) => {
    const data = response.data;

    // Global toast for mutating endpoints success
    if (['post', 'put', 'patch', 'delete'].includes(response.config.method?.toLowerCase() || '')) {
      const isRefresh = response.config.url?.includes('/refresh');
      if (data && data.status === "success" && data.message && !isRefresh && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("api-toast", {
            detail: {
              title: "Berhasil",
              message: data.message,
              type: "success",
              id: Math.random().toString()
            }
          })
        );
      }
    }

    // Save token to memory if present in login/refresh response
    if (data && data.status === "success" && data.data && data.data.access_token) {
      const token = data.data.access_token;
      setAccessToken(token);
    }

    // Unwrap envelope wrapper for direct consumption
    if (data && data.data !== undefined) {
      if (Array.isArray(data.data)) {
        // Pattern 1: { data: [], current_page: 1 } OR { status: "success", data: [], meta: {} }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { data: arrayData, status: _status, message: _message, ...rest } = data;
        response.data = {
          data: arrayData,
          ...rest,
        };
      } else if (
        typeof data.data === "object" &&
        data.data !== null &&
        Array.isArray((data.data as Record<string, unknown>).data)
      ) {
        // Pattern 2: { status: "success", data: { data: [], meta: {} } }
        const nestedData = data.data as Record<string, unknown>;
        const { data: arrayData, ...nestedRest } = nestedData;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { data: _rootData, status: _status2, message: _message2, ...rootRest } = data;
        response.data = {
          data: arrayData,
          ...rootRest,
          ...nestedRest,
        };
      } else {
        // Detail endpoint: { data: { id: 1 } } or { status: "success", data: { id: 1 } }
        response.data = data.data;
      }
    } else if (data && typeof data === "object" && !("status" in data) && !("data" in data)) {
      // Root object but no data/status properties (edge case fallback)
      response.data = data;
    }

    return response;
  },
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as CustomAxiosRequestConfig | undefined;

    // Handle Blob error response parsing when responseType is 'blob'
    if (error.response?.data instanceof Blob && (error.response.data as Blob).type?.includes("application/json")) {
      try {
        const text = await (error.response.data as Blob).text();
        const jsonError = JSON.parse(text);
        error.response.data = jsonError;
      } catch {
        // Fallback if parsing fails
      }
    }

      // Normalize Error Envelope so component catch blocks easily extract error message
      if (error.response?.data && typeof error.response.data === "object") {
        const errData = error.response.data as { status?: string; message?: string; errorMessage?: string };
        if (errData.status === "error" && errData.message && !errData.errorMessage) {
          errData.errorMessage = errData.message;
        }
        
        // Global toast for API errors
        if (errData.message && typeof window !== "undefined") {
          const isGetRequest = originalRequest?.method?.toLowerCase() === "get";
          const is401 = error.response.status === 401;
          const isLogin = originalRequest?.url?.includes("/login");
          
          if (!is401 || isLogin) {
            if (!isGetRequest) {
              // Use the message provided by the backend directly
              const isValidation = error.response.status === 422;
              window.dispatchEvent(
                new CustomEvent("api-toast", {
                  detail: {
                    title: isValidation ? "Validasi Gagal" : "Terjadi Kesalahan",
                    message: errData.message,
                    type: isValidation ? "warning" : "error",
                    id: Math.random().toString()
                  }
                })
              );
            }
          }
        }
      }

    // Token expiration and auto-refresh logic
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const url = originalRequest.url;
      if (url?.includes("/login") || url?.includes("/refresh")) {
        clearAccessToken();
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      const isFirstInQueue = failedQueue.length === 0;

      const retryPromise = new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(() => {
        return api(originalRequest);
      });

      if (isFirstInQueue) {
        ensureTokenRefreshed()
          .then(() => {
            processQueue(null);
          })
          .catch((refreshErr) => {
            processQueue(refreshErr);
            useAuthStore.getState().logout(true);
          });
      }

      return retryPromise;
    }

    return Promise.reject(error);
  }
);

