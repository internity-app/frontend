import axios from 'axios';

/**
 * Klien tanpa interceptor khusus endpoint refresh token, dipisahkan dari `plugins/axios.ts`
 * agar refresh tidak memicu interceptor (loop) dan tidak ada dependensi melingkar dengan router/store.
 */
export const authClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Accept-Language': 'id',
    'X-Client-Type': 'web',
  },
});
