import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { AuditLog, LoginHistory, QueryParams } from "@/types";
import { auditLogsService, loginHistoriesService } from "@/services";

export function useAuditLogsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<AuditLog>(
    queryKeys.auditLogs(params),
    () => auditLogsService.getAuditLogs(params),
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
      const res = await auditLogsService.getAuditLogById(id);
      return res.data || null;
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
    () => loginHistoriesService.getLoginHistories(params),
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
      const res = await loginHistoriesService.getLoginHistoryById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

