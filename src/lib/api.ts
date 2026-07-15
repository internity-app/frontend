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

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (originalRequest.url === "/login" || originalRequest.url === "/refresh") {
        return Promise.reject(error);
      }

      // Jika "Remember Me" tidak aktif, langsung batalkan refresh token dan redirect ke login
      const rememberMe = typeof window !== "undefined" && localStorage.getItem("remember_me") === "true";
      if (!rememberMe) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          sessionStorage.removeItem("user");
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
        await api.post("/refresh");
        
        processQueue(null);
        isRefreshing = false;
        
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          sessionStorage.removeItem("user");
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
