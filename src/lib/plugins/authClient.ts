import axios from 'axios';
import { currentLocale } from '@/lib/locale';

export const authClient = axios.create({
  baseURL: import.meta.env.DEV ? '/api/' : import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Accept-Language': 'id',
    'X-Client-Type': 'web',
  },
});

authClient.interceptors.request.use((config) => {
  config.headers['Accept-Language'] = currentLocale.value;
  return config;
});
