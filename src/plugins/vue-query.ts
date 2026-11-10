import { QueryClient } from "@tanstack/vue-query";
import { isAxiosError } from "axios";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 15,
      gcTime: 1000 * 60 * 30,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: (failureCount, error) => failureCount < 1 && !(isAxiosError(error) && error.response !== undefined && error.response.status < 500),
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: 0,
      /** Tanpa ini mutation berhenti "pending" selamanya saat browser mengira offline, sehingga tombol submit terkunci sampai halaman di-refresh. */
      networkMode: 'always',
    },
  },
});
