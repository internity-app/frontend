import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { ImportBatch, QueryParams } from "@/types";
import { importsTrackingService } from "@/services/school/importsTrackingService";

export function useImportBatchesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<ImportBatch>(
    ["import-batches", params],
    () => importsTrackingService.getImportBatches(params),
    { enabled }
  );
}

export function useImportBatchDetailQuery(id: number | string | null, params?: QueryParams, enabled = true) {
  return useQuery<ImportBatch | null>({
    queryKey: ["import-batch-detail", id, params],
    queryFn: async () => {
      if (!id) return null;
      const res = await importsTrackingService.getImportBatchDetail(id, params);
      return res.data;
    },
    enabled: Boolean(id) && enabled,
  });
}
