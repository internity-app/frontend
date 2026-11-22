import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { AuditLog, AuditLogExportParams, AuditLogFilters } from '@/types/System/AuditLogs/auditLog';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';

export const AuditLogService = {
  async getAuditLogs(filters?: AuditLogFilters): Promise<ApiResponse<ApiPaginationResponse<AuditLog>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AuditLog>>>('/v1/system/audit-logs', { params: filters });
    return response.data;
  },

  async exportAuditLogs(params: AuditLogExportParams): Promise<ApiResponse<ExportBatch>> {
    const response = await api.post<ApiResponse<ExportBatch>>('/v1/system/audit-logs/export', { ...params, format: 'xlsx' });
    return response.data;
  },

  async getAuditLogDetail(id: number | string): Promise<ApiResponse<AuditLog>> {
    const response = await api.get<ApiResponse<AuditLog>>(`/v1/system/audit-logs/${id}`);
    return response.data;
  }
};
