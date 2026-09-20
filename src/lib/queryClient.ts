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

  // Simpan fungsi original
  const originalInvalidateQueries = queryClient.invalidateQueries.bind(queryClient);

  // Monkey-patch untuk mendeteksi setiap pemanggilan invalidateQueries di tab ini
  queryClient.invalidateQueries = async (filters, options) => {
    // Jalankan invalidasi original di tab ini
    const result = await originalInvalidateQueries(filters, options);

    // Broadcast key yang spesifik ke tab lain (jangan broadcast jika asal pemanggilan ini DARI channel)
    if (filters && filters.queryKey && !options?.throwOnError /* Penanda dummy opsional jika perlu, tapi kita pakai flag di payload */) {
      try {
        querySyncChannel.postMessage({
          type: "INVALIDATE_SPECIFIC",
          queryKey: filters.queryKey,
        });
      } catch {
        // Abaikan error channel
      }
    }
    return result;
  };

  // Dengarkan instruksi invalidasi spesifik dari tab lain
  querySyncChannel.onmessage = (event) => {
    if (event.data?.type === "INVALIDATE_SPECIFIC" && event.data.queryKey) {
      // Jalankan fungsi original agar tidak terjadi infinite loop broadcast
      originalInvalidateQueries({ queryKey: event.data.queryKey });
    }
  };
}
