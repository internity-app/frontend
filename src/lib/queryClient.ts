import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  queryCache: new QueryCache(),
  mutationCache: new MutationCache(),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      gcTime: 1000 * 60 * 15,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: (failureCount, error: unknown) => {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 2;
      },
    },
  },
});

if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  const querySyncChannel = new BroadcastChannel("internity_query_sync");

  queryClient.getMutationCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "success") {
      try {
        querySyncChannel.postMessage({ type: "INVALIDATE_QUERIES" });
      } catch {
        // Ignore channel errors
      }
    }
  });

  querySyncChannel.onmessage = (event) => {
    if (event.data?.type === "INVALIDATE_QUERIES") {
      queryClient.invalidateQueries();
    }
  };
}
