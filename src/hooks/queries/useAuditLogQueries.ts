import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AuditLog, LoginHistory, QueryParams } from "@/types";

export function useAuditLogsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<AuditLog>(
    queryKeys.auditLogs(params),
    () => systemService.getAuditLogs(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useAuditLogDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<AuditLog | null>({
    queryKey: queryKeys.auditLogDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await systemService.getAuditLogById(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useLoginHistoriesQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<LoginHistory>(
    queryKeys.loginHistories(params),
    () => systemService.getLoginHistories(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useLoginHistoryDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<LoginHistory | null>({
    queryKey: queryKeys.loginHistoryDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await systemService.getLoginHistoryById(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

