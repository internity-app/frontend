import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { DashboardData } from "@/types";

export function useDashboardQuery(enabled = true, period_id?: string) {
  return useQuery<DashboardData | null>({
    queryKey: [...queryKeys.dashboard(), period_id].filter(Boolean),
    queryFn: async () => {
      const res = await systemService.getDashboardData(period_id ? { period_id } : undefined);
      if (res.data && "role" in res.data) {
        return res.data as unknown as DashboardData;
      }
      return (
        (res.data?.data as DashboardData) ||
        (res.data as unknown as DashboardData) ||
        null
      );
    },
    enabled,
  });
}
