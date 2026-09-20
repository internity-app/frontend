import { api } from "@/lib/api";
import { DashboardData, QueryParams } from "@/types";

export const dashboardService = {
  getDashboardData: async (params?: QueryParams) => {
    return await api.get<{ data?: DashboardData } | DashboardData>("/v1/dashboard", { params });
  },
};
