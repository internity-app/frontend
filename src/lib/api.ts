import axios from "axios";

const API_URL = "/api";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "X-Client-Type": "web",
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

// Request Interceptor: Attach Bearer token from storage
api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token") || sessionStorage.getItem("access_token");
      if (token) {
        config.headers["Authorization"] = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

// Response Interceptor: Save token, unwrap envelopes, and handle token refresh
api.interceptors.response.use(
  (response) => {
    const data = response.data;

    // Save token if present in the login/refresh response
    if (data && data.status === "success" && data.data && data.data.access_token) {
      const token = data.data.access_token;
      const rememberMe = typeof window !== "undefined" && localStorage.getItem("remember_me") === "true";
      if (rememberMe) {
        localStorage.setItem("access_token", token);
      } else {
        sessionStorage.setItem("access_token", token);
      }
    }

    // Unwrap envelope wrapper
    if (data && data.status === "success" && data.data !== undefined) {
      if (data.data && typeof data.data === "object" && "data" in data.data && "meta" in data.data) {
        const flattened = {
          data: data.data.data,
          ...data.data.meta,
        };
        response.data = flattened;
      } else {
        response.data = data.data;
      }
    } else if (data && data.data !== undefined && !("status" in data)) {
      // Raw Laravel resource wrapper e.g. /v1/user
      response.data = data.data;
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      const url = originalRequest.url;
      if (url?.includes("/login") || url?.includes("/refresh")) {
        return Promise.reject(error);
      }

      // If "Remember Me" is not active, immediately clear session and redirect to login
      const rememberMe = typeof window !== "undefined" && localStorage.getItem("remember_me") === "true";
      if (!rememberMe) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem("access_token");
          sessionStorage.removeItem("user");
          sessionStorage.removeItem("access_token");
          if (
            window.location.pathname !== "/login" && 
            window.location.pathname !== "/login/" && 
            window.location.pathname !== "/"
          ) {
            window.location.href = "/login";
          }
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await api.post("/v1/auth/refresh");
        
        processQueue(null);
        isRefreshing = false;
        
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem("access_token");
          sessionStorage.removeItem("user");
          sessionStorage.removeItem("access_token");
          if (
            window.location.pathname !== "/login" && 
            window.location.pathname !== "/login/" && 
            window.location.pathname !== "/"
          ) {
            window.location.href = "/login";
          }
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
