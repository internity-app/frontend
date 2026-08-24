import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { DashboardData } from "@/types";

export function useDashboardQuery(enabled = true, period_id?: string) {
  return useQuery<DashboardData | null>({
    queryKey: [...queryKeys.dashboard(), period_id].filter(Boolean),
    queryFn: async () => {
      const res = await systemService.getDashboardData(period_id ? { period_id } : undefined);
      const resData = res.data;
      if (resData && "role" in resData) {
        return resData as DashboardData;
      }
      if (resData && "data" in resData) {
        return resData.data as DashboardData;
      }
      return null;
    },
    enabled,
  });
}
