import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { AuditLog, AuditLogFilters } from '@/types/System/AuditLogs/auditLog';

export const AuditLogService = {
  async getAuditLogs(filters?: AuditLogFilters): Promise<ApiResponse<ApiPaginationResponse<AuditLog>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AuditLog>>>('/v1/system/audit-logs', { params: filters });
    return response.data;
  },

  async getAuditLogDetail(id: number | string): Promise<ApiResponse<AuditLog>> {
    const response = await api.get<ApiResponse<AuditLog>>(`/v1/system/audit-logs/${id}`);
    return response.data;
  }
};
