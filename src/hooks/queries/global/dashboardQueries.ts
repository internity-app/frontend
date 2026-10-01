import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { DashboardData } from "@/types";
import { dashboardService } from "@/services";

export function useDashboardQuery(enabled = true, period_id?: string) {
  return useQuery<DashboardData>({
    queryKey: [...queryKeys.dashboard(), period_id].filter(Boolean),
    queryFn: async () => {
      const res = await dashboardService.getDashboardData(period_id ? { period_id } : undefined);
      return res.data;
    },
    enabled,
  });
}
