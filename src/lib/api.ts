import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "./authToken";
import { useAuthStore } from "@/stores/useAuthStore";
import { ApiErrorResponse } from "@/types";
import { resolveApiError } from "./utils";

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
    "Accept-Language": "id",
  },
});

interface QueueItem {
  resolve: (value?: void | PromiseLike<void>) => void;
  reject: (reason?: Error | AxiosError) => void;
}

let failedQueue: QueueItem[] = [];
let refreshPromise: Promise<void> | null = null;

export async function ensureTokenRefreshed(): Promise<void> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshRes = await api.post<{ access_token?: string; data?: { access_token?: string } }>("/v1/auth/refresh");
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

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    const methodUpper = config.method?.toUpperCase();
    if (methodUpper && ["PUT", "PATCH", "DELETE"].includes(methodUpper)) {
      config.headers["X-HTTP-Method-Override"] = methodUpper;
      config.method = "POST";

      if (config.data && !(config.data instanceof FormData) && typeof config.data === "object") {
        config.data._method = methodUpper;
      } else if (config.data instanceof FormData) {
        config.data.append("_method", methodUpper);
      }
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

api.interceptors.response.use(
  (response) => {
    const data = response.data;

    const effectiveMethod = (response.config.headers?.["X-HTTP-Method-Override"] as string) || response.config.method || "";
    if (['post', 'put', 'patch', 'delete'].includes(effectiveMethod.toLowerCase())) {
      const url = response.config.url || "";
      const isRefresh = url.includes('/refresh');
      const isAuthTransition = url.includes('/login') || url.includes('/logout');
      const isHeartbeat = url.includes('/heartbeat');
      const isDeviceToken = url.includes('/device-token');
      const isChatRead = url.includes('/read') || url.includes('/delivered');

      if (data && data.status === "success" && data.message && !isRefresh && !isAuthTransition && !isHeartbeat && !isDeviceToken && !isChatRead && typeof window !== "undefined") {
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

      if (data && data.status === "success" && data.message && typeof window !== "undefined") {
        if (url.includes('/login')) {
          sessionStorage.setItem("login_message", data.message);
        } else if (url.includes('/logout')) {
          sessionStorage.setItem("logout_message", data.message);
        }
      }
    }

    if (data && data.status === "success" && data.data && data.data.access_token) {
      const token = data.data.access_token;
      setAccessToken(token);
    }

    if (data && data.data !== undefined) {
      if (Array.isArray(data.data)) {
        const arrayData = data.data;
        const rest = Object.fromEntries(
          Object.entries(data).filter(([k]) => !['data', 'status', 'message'].includes(k))
        );
        response.data = {
          data: arrayData,
          ...rest,
        };
      } else if (
        typeof data.data === "object" &&
        data.data !== null &&
        Array.isArray((data.data as { data?: unknown[] }).data)
      ) {
        const nestedData = data.data as { data: unknown[]; [key: string]: unknown };
        const arrayData = nestedData.data;
        const nestedRest = Object.fromEntries(
          Object.entries(nestedData).filter(([k]) => k !== 'data')
        );
        const rootRest = Object.fromEntries(
          Object.entries(data).filter(([k]) => !['data', 'status', 'message'].includes(k))
        );
        response.data = {
          data: arrayData,
          ...rootRest,
          ...nestedRest,
        };
      } else {
        response.data = data.data;
      }
    } else if (data && typeof data === "object" && !("status" in data) && !("data" in data)) {
      response.data = data;
    }

    return response;
  },
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as CustomAxiosRequestConfig | undefined;

    if (error.response?.data instanceof Blob && (error.response.data as Blob).type?.includes("application/json")) {
      try {
        const text = await (error.response.data as Blob).text();
        const jsonError = JSON.parse(text);
        error.response.data = jsonError;
      } catch {
      }
    }

    const isLogin = originalRequest?.url?.includes("/login") ?? false;
    const isRefresh = originalRequest?.url?.includes("/refresh") ?? false;
    const isGetRequest = originalRequest?.method?.toLowerCase() === "get";
    const is401 = error.response?.status === 401;
    const isNetworkError = !error.response;
    const showToastForGet = Boolean(
      originalRequest?.headers && originalRequest.headers["x-show-toast-on-error"] === "true"
    );

    const resolved = resolveApiError(error, { isLogin });

    if (error.response?.data && typeof error.response.data === "object") {
      const errData = error.response.data as { status?: string; message?: string; errorMessage?: string };
      errData.errorMessage = resolved.message;
      if (errData.status === "error") {
        errData.message = resolved.message;
      }
    }

    if (resolved.shouldToast && typeof window !== "undefined") {
      // Sembunyikan toast timeout/network error jika ini adalah request background refresh token (misal saat di halaman utama / landing page)
      if (isNetworkError && isRefresh) {
        // do nothing
      } else if (!is401 || isLogin) {
        if (!isGetRequest || showToastForGet) {
          window.dispatchEvent(
            new CustomEvent("api-toast", {
              detail: {
                title: resolved.title,
                message: resolved.message,
                type: resolved.type,
                id: Math.random().toString(),
              },
            })
          );
        }
      }
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const url = originalRequest.url;
      if (url?.includes("/login") || url?.includes("/refresh")) {
        clearAccessToken();
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      const isFirstInQueue = failedQueue.length === 0;

      const retryPromise = new Promise<void>((resolve, reject) => {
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
            processQueue(refreshErr as AxiosError);
            useAuthStore.getState().logout(true);
          });
      }

      return retryPromise;
    }

    return Promise.reject(error);
  }
);

