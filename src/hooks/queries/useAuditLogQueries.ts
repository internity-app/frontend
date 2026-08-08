import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AuditLog, LoginHistory, QueryParams } from "@/types";

export function useAuditLogsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<AuditLog>(
    queryKeys.auditLogs(params as Record<string, unknown>),
    () => systemService.getAuditLogs(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useLoginHistoriesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<LoginHistory>(
    queryKeys.loginHistories(params as Record<string, unknown>),
    () => systemService.getLoginHistories(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
