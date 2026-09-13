import { api } from "@/lib/api";
import { Announcement, AuditLog, LoginHistory, PaginatedMeta, ImportBatchItem, QueryParams, DashboardData, ExportResponse, TrashedFile, ApiResponse } from "@/types";

export const systemService = {
  getAnnouncements: async (params?: QueryParams) => {
    return await api.get<{ data: Announcement[]; meta?: PaginatedMeta }>("/v1/school/announcements", { params });
  },

  getAnnouncementById: async (id: number | string) => {
    return await api.get<Announcement>(`/v1/school/announcements/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createAnnouncement: async (data: FormData) => {
    return await api.post<{ data: Announcement }>("/v1/school/announcements", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  updateAnnouncement: async (id: number | string, data: FormData) => {
    return await api.post<{ data: Announcement }>(`/v1/school/announcements/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteAnnouncement: async (id: number | string) => {
    return await api.delete<{ message?: string; data?: void }>(`/v1/school/announcements/${id}`);
  },

  getAuditLogs: async (params?: QueryParams) => {
    return await api.get<{ data: AuditLog[]; meta?: PaginatedMeta }>("/v1/system/audit-logs", { params });
  },

  getAuditLogById: async (id: number | string) => {
    return await api.get<{ data: AuditLog }>(`/v1/system/audit-logs/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  getLoginHistories: async (params?: QueryParams) => {
    return await api.get<{ data: LoginHistory[]; meta?: PaginatedMeta }>("/v1/system/login-histories", { params });
  },

  getLoginHistoryById: async (id: number | string) => {
    return await api.get<{ data: LoginHistory }>(`/v1/system/login-histories/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  getExportStatus: async (id: number | string) => {
    return await api.get<ExportResponse>(`/v1/system/exports/${id}`);
  },

  getImportStatus: async (id: number | string) => {
    return await api.get<{ data: ImportBatchItem }>(`/v1/system/imports/${id}`);
  },

  getSignature: async () => {
    return await api.get<{ file_path: string }>("/v1/auth/signature");
  },

  uploadSignature: async (data: FormData) => {
    return await api.post<{ file_path: string }>("/v1/auth/signature", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteSignature: async () => {
    return await api.delete("/v1/auth/signature");
  },

  getDashboardData: async (params?: QueryParams) => {
    return await api.get<{ data?: DashboardData } | DashboardData>("/v1/dashboard", { params });
  },

  getTrashedFiles: async (params?: QueryParams) => {
    return await api.get<{ data: TrashedFile[]; meta?: PaginatedMeta }>("/v1/system/trash/files", { params });
  },

  restoreTrashedFile: async (id: number | string) => {
    return await api.post<ApiResponse<TrashedFile>>(`/v1/system/trash/files/${id}/restore`);
  },

  forceDeleteTrashedFile: async (id: number | string) => {
    return await api.delete<ApiResponse<void>>(`/v1/system/trash/files/${id}/force`);
  },
};

