import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { DashboardData } from "@/types";

export function useDashboardQuery(enabled = true) {
  return useQuery<DashboardData | null>({
    queryKey: queryKeys.dashboard(),
    queryFn: async () => {
      const res = await systemService.getDashboardData();
      return res.data?.data || null;
    },
    enabled,
  });
}
