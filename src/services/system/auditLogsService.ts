import { api } from "@/lib/api";
import { AuditLog, PaginatedResponse, QueryParams } from "@/types";

export const auditLogsService = {
  getAuditLogs: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AuditLog>>("/v1/system/audit-logs", { params });
  },

  getAuditLogById: async (id: number | string) => {
    return await api.get<AuditLog>(`/v1/system/audit-logs/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
};
