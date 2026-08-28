import { api } from "@/lib/api";
import { Announcement, Feedback, FollowUp, AuditLog, LoginHistory, PaginatedMeta, ImportBatchItem, QueryParams, FeedbackPayload, DashboardData, ExportResponse, StoreFollowUpPayload } from "@/types";

export const systemService = {
  getAnnouncements: async (params?: QueryParams) => {
    return await api.get<{ data: Announcement[]; meta?: PaginatedMeta }>("/v1/school/announcements", { params });
  },

  getAnnouncementById: async (id: number | string) => {
    return await api.get<{ data: Announcement }>(`/v1/school/announcements/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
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
    return await api.delete(`/v1/school/announcements/${id}`);
  },

  getFeedbacks: async (params?: QueryParams) => {
    return await api.get<{ data: Feedback[]; meta?: PaginatedMeta }>("/v1/school/feedbacks", { params });
  },

  createFeedback: async (data: FeedbackPayload) => {
    return await api.post<{ data: Feedback }>("/v1/school/feedbacks", data);
  },

  updateFeedback: async (id: number | string, data: FeedbackPayload) => {
    return await api.put<{ data: Feedback }>(`/v1/school/feedbacks/${id}`, data);
  },

  deleteFeedback: async (id: number | string) => {
    return await api.delete(`/v1/school/feedbacks/${id}`);
  },

  getFollowUps: async (params?: QueryParams) => {
    return await api.get<{ data: FollowUp[]; meta?: PaginatedMeta }>("/v1/school/follow-ups", { params });
  },

  createFollowUp: async (data: StoreFollowUpPayload) => {
    return await api.post<{ data: FollowUp }>("/v1/school/follow-ups", data);
  },

  updateFollowUp: async (id: number | string, data: StoreFollowUpPayload) => {
    return await api.put<{ data: FollowUp }>(`/v1/school/follow-ups/${id}`, data);
  },

  deleteFollowUp: async (id: number | string) => {
    return await api.delete(`/v1/school/follow-ups/${id}`);
  },

  getAuditLogs: async (params?: QueryParams) => {
    return await api.get<{ data: AuditLog[]; meta?: PaginatedMeta }>("/v1/system/audit-logs", { params });
  },

  getLoginHistories: async (params?: QueryParams) => {
    return await api.get<{ data: LoginHistory[]; meta?: PaginatedMeta }>("/v1/system/login-histories", { params });
  },

  getExportStatus: async (id: number | string) => {
    return await api.get<ExportResponse>(`/v1/system/exports/${id}`);
  },

  getImportStatus: async (id: number | string) => {
    return await api.get<{ data: ImportBatchItem }>(`/v1/system/imports/${id}`);
  },

  getCalendarInfo: async (params?: QueryParams) => {
    return await api.get<{ data: Record<string, string | number | boolean | object | null> }>("/v1/system/calendar-info", { params });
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
};
