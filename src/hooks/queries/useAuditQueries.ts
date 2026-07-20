import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAuditLogsQuery = (page: number, perPage: number, search: string, filterAction: string, enabled = true) => {
  return useQuery({
    queryKey: ["auditLogs", search, filterAction, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        const queryTerm = search.trim();
        if (/^\d+$/.test(queryTerm)) {
          params.user_id = queryTerm;
        } else {
          params.table_name = queryTerm;
        }
      }
      if (filterAction) {
        params.action = filterAction;
      }
      const res = await api.get("/v1/system/audit-logs", { params });
      return {
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || perPage
        }
      };
    },
    enabled
  });
};

export const useLoginHistoriesQuery = (page: number, perPage: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["loginHistories", search, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/system/login-histories", { params });
      return {
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || perPage
        }
      };
    },
    enabled
  });
};

