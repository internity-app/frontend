import { api } from "@/lib/api";
import { Announcement, Feedback, FollowUp, AuditLog, LoginHistory, PaginatedMeta, ImportBatchItem, QueryParams, FeedbackPayload } from "@/types";

export const systemService = {
  // Announcements (school-side)
  getAnnouncements: async (params?: QueryParams) => {
    return await api.get<{ data: Announcement[]; meta?: PaginatedMeta }>("/v1/school/announcements", { params });
  },

  getAnnouncementById: async (id: number | string) => {
    return await api.get<Announcement>(`/v1/school/announcements/${id}`);
  },

  createAnnouncement: async (data: FormData) => {
    return await api.post("/v1/school/announcements", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  updateAnnouncement: async (id: number | string, data: FormData) => {
    return await api.post(`/v1/school/announcements/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteAnnouncement: async (id: number | string) => {
    return await api.delete(`/v1/school/announcements/${id}`);
  },

  // Feedbacks
  getFeedbacks: async (params?: QueryParams) => {
    return await api.get<{ data: Feedback[]; meta?: PaginatedMeta }>("/v1/school/feedbacks", { params });
  },

  createFeedback: async (data: FeedbackPayload) => {
    return await api.post("/v1/school/feedbacks", data);
  },

  updateFeedback: async (id: number | string, data: FeedbackPayload) => {
    return await api.put(`/v1/school/feedbacks/${id}`, data);
  },

  deleteFeedback: async (id: number | string) => {
    return await api.delete(`/v1/school/feedbacks/${id}`);
  },

  // Follow Ups
  getFollowUps: async (params?: QueryParams) => {
    return await api.get<{ data: FollowUp[]; meta?: PaginatedMeta }>("/v1/school/follow-ups", { params });
  },

  createFollowUp: async (data: Record<string, unknown>) => {
    return await api.post("/v1/school/follow-ups", data);
  },

  updateFollowUp: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/school/follow-ups/${id}`, data);
  },

  deleteFollowUp: async (id: number | string) => {
    return await api.delete(`/v1/school/follow-ups/${id}`);
  },

  // Audit Logs
  getAuditLogs: async (params?: QueryParams) => {
    return await api.get<{ data: AuditLog[]; meta?: PaginatedMeta }>("/v1/system/audit-logs", { params });
  },

  // Login Histories
  getLoginHistories: async (params?: QueryParams) => {
    return await api.get<{ data: LoginHistory[]; meta?: PaginatedMeta }>("/v1/system/login-histories", { params });
  },

  // Export Status Polling
  getExportStatus: async (id: number | string) => {
    return await api.get<{ data: { id: number; status: string; download_url: string | null; error_message?: string } }>(`/v1/system/exports/${id}`);
  },

  // Import Status Polling
  getImportStatus: async (id: number | string) => {
    return await api.get<{ data: ImportBatchItem }>(`/v1/system/imports/${id}`);
  },

  // Calendar Info
  getCalendarInfo: async (params?: QueryParams) => {
    return await api.get("/v1/system/calendar-info", { params });
  },

  // Signature / Settings
  // Master Digital Signature
  getSignature: async () => {
    return await api.get<{ file_path: string }>("/v1/auth/signature");
  },

  uploadSignature: async (data: FormData) => {
    return await api.post("/v1/auth/signature", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteSignature: async () => {
    return await api.delete("/v1/auth/signature");
  },

  // Dashboard
  getDashboard: async () => {
    return await api.get<{ data: Record<string, unknown> }>("/v1/dashboard");
  },
};
