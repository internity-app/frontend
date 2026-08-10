import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "./authToken";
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

import { getUserScope } from "./userScope";

// Request Interceptor: Attach Bearer token & Auto-scope GET requests
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    if (config.method?.toLowerCase() === "get") {
      const scope = getUserScope();
      const url = config.url || "";

      // Skip scope injection for internal lookups
      const isInternalLookup =
        url.includes("/v1/user") ||
        url.includes("/v1/system/roles") ||
        url.includes("/v1/auth/") ||
        url.includes("/v1/dashboard") ||
        config.params?._raw === true;

      const isCompanyEndpoint = url.includes("/v1/company/");

      if (scope && !scope.isSuperAdmin && !isInternalLookup) {
        config.params = config.params || {};

        // Company ID: inject for both /v1/school/* and /v1/company/* endpoints
        if (scope.companyId && config.params.company_id === undefined) {
          config.params.company_id = scope.companyId;
        }

        // School scope params: only inject for non-company endpoints (school/system)
        if (!isCompanyEndpoint) {
          if (scope.majorId && config.params.major_id === undefined) {
            config.params.major_id = scope.majorId;
          }
          if (scope.classId && config.params.class_id === undefined) {
            config.params.class_id = scope.classId;
          }
          if (!scope.majorId && scope.schoolSupervisorId && config.params.school_supervisor_id === undefined) {
            config.params.school_supervisor_id = scope.schoolSupervisorId;
          }
        }
      }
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

    // Save token to memory if present in login/refresh response
    if (data && data.status === "success" && data.data && data.data.access_token) {
      const token = data.data.access_token;
      setAccessToken(token);
    }

    // Unwrap envelope wrapper for direct consumption
    if (data && data.data !== undefined) {
      if (Array.isArray(data.data)) {
        // Pattern 1: { data: [], current_page: 1 } OR { status: "success", data: [], meta: {} }
        const { data: arrayData, status, message, ...rest } = data;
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
        const { data: _rootData, status, message, ...rootRest } = data;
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
      
      // Global toast only for unexpected server errors (5xx) to avoid double-toast with page-level handlers
      if (error.response.status >= 500 && errData.message && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("api-toast", {
            detail: {
              title: "Terjadi Kesalahan",
              message: errData.message,
              type: "error"
            }
          })
        );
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
            clearAccessToken();
            if (typeof window !== "undefined") {
              document.cookie = "internity_refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;";
              if (
                window.location.pathname !== "/login" &&
                window.location.pathname !== "/login/" &&
                window.location.pathname !== "/"
              ) {
                window.location.href = "/login";
              }
            }
          });
      }

      return retryPromise;
    }

    return Promise.reject(error);
  }
);
