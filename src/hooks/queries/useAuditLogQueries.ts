import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AuditLog, LoginHistory, PaginatedMeta, QueryParams } from "@/types";

export function useAuditLogsQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery<{ data: AuditLog[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.auditLogs(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await systemService.getAuditLogs(params);
      const resData = res.data as unknown as {
        data: AuditLog[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const logs = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? logs.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: logs,
        meta: {
          current_page: currentPage,
          last_page: lastPage,
          total,
          per_page: perPage,
          from: (currentPage - 1) * perPage + 1,
          to: Math.min(currentPage * perPage, total),
        },
      };
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });
}

export function useLoginHistoriesQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery<{ data: LoginHistory[]; meta: PaginatedMeta }>({
    queryKey: ["login-histories", params],
    queryFn: async () => {
      const res = await systemService.getLoginHistories(params);
      const resData = res.data as unknown as {
        data: LoginHistory[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const histories = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? histories.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: histories,
        meta: {
          current_page: currentPage,
          last_page: lastPage,
          total,
          per_page: perPage,
          from: (currentPage - 1) * perPage + 1,
          to: Math.min(currentPage * perPage, total),
        },
      };
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });
}
