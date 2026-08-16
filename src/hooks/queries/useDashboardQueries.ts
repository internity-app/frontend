import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { DashboardData } from "@/types";

export function useDashboardQuery(enabled = true) {
  return useQuery<DashboardData | null>({
    queryKey: queryKeys.dashboard(),
    queryFn: async () => {
      const res = await systemService.getDashboardData();
      // Interceptor unwraps { data: { role: ... } } into res.data
      if (res.data && 'role' in res.data) {
        return res.data as unknown as DashboardData;
      }
      return (res.data?.data as DashboardData) || (res.data as unknown as DashboardData) || null;
    },
    enabled,
  });
}
