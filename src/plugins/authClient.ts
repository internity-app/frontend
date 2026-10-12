import axios from 'axios';

/**
 * Klien HTTP polos tanpa interceptor, khusus untuk endpoint refresh token.
 * Dipisahkan dari `plugins/axios.ts` agar permintaan refresh tidak memicu interceptor (mencegah loop)
 * dan agar tidak ada dependensi melingkar dengan router/store.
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
