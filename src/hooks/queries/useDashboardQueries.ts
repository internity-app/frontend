import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useDashboardQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["dashboardData"],
    queryFn: async () => {
      const res = await api.get("/v1/dashboard");
      return res.data?.data || res.data || null;
    },
    enabled
  });
};
