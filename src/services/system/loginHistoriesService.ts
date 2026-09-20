import { api } from "@/lib/api";
import { LoginHistory, PaginatedResponse, QueryParams } from "@/types";

export const loginHistoriesService = {
  getLoginHistories: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<LoginHistory>>("/v1/system/login-histories", { params });
  },

  getLoginHistoryById: async (id: number | string) => {
    return await api.get<LoginHistory>(`/v1/system/login-histories/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
};
