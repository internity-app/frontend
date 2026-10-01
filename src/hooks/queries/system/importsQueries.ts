import { useQuery } from "@tanstack/react-query";
import { importsService } from "@/services/system/importsService";
import { queryKeys } from "@/constants/queryKeys";
import { ImportBatchItem } from "@/types";

export function useImportStatusQuery(id: number | string | null, params?: { school_id?: string | number }, enabled = true) {
  return useQuery<ImportBatchItem | null>({
    queryKey: queryKeys.importStatus(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await importsService.getImportStatus(id, params);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 2000;
      if (data.status === "completed" || data.status === "failed") return false;
      return 2000;
    },
  });
}
