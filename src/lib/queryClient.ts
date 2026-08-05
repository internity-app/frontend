import { QueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 menit data dianggap segar
      gcTime: 1000 * 60 * 15,    // Garbage collection 15 menit
      refetchOnWindowFocus: false,
      retry: (failureCount, error: unknown) => {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      onError: (error: unknown) => {
        toast.error(getErrorMessage(error));
      },
    },
  },
});
