import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAuditLogsQuery = (page: number, perPage: number, search: string, filterAction: string, enabled = true) => {
  return useQuery({
    queryKey: ["auditLogs", search, filterAction, perPage, page],
    queryFn: async () => {
      const params: any = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (filterAction) {
        params.action = filterAction;
      }
      const res = await api.get("/v1/system/audit-logs", { params });
      return {
        data: res.data.data || [],
        pagination: res.data.meta || { current_page: 1, last_page: 1, total: 0, per_page: perPage }
      };
    },
    enabled
  });
};

export const useLoginHistoriesQuery = (page: number, perPage: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["loginHistories", search, perPage, page],
    queryFn: async () => {
      const params: any = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/system/login-histories", { params });
      return {
        data: res.data.data || [],
        pagination: res.data.meta || { current_page: 1, last_page: 1, total: 0, per_page: perPage }
      };
    },
    enabled
  });
};
