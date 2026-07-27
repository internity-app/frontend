import { api } from "@/lib/api";
import { Announcement, Feedback, FollowUp, AuditLog, PaginatedMeta } from "@/types";

export const systemService = {
  // Announcements (school-side)
  getAnnouncements: async (params?: Record<string, any>) => {
    return await api.get<{ data: Announcement[]; meta?: PaginatedMeta }>("/v1/school/announcements", { params });
  },

  getAnnouncementById: async (id: number | string) => {
    return await api.get<{ data: Announcement }>(`/v1/school/announcements/${id}`);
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
  getFeedbacks: async (params?: Record<string, any>) => {
    return await api.get<{ data: Feedback[]; meta?: PaginatedMeta }>("/v1/feedbacks", { params });
  },

  createFeedback: async (data: Record<string, any>) => {
    return await api.post("/v1/feedbacks", data);
  },

  updateFeedback: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/feedbacks/${id}`, data);
  },

  deleteFeedback: async (id: number | string) => {
    return await api.delete(`/v1/feedbacks/${id}`);
  },

  // Follow Ups
  getFollowUps: async (params?: Record<string, any>) => {
    return await api.get<{ data: FollowUp[]; meta?: PaginatedMeta }>("/v1/follow-ups", { params });
  },

  createFollowUp: async (data: Record<string, any>) => {
    return await api.post("/v1/follow-ups", data);
  },

  updateFollowUp: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/follow-ups/${id}`, data);
  },

  deleteFollowUp: async (id: number | string) => {
    return await api.delete(`/v1/follow-ups/${id}`);
  },

  // Audit Logs
  getAuditLogs: async (params?: Record<string, any>) => {
    return await api.get<{ data: AuditLog[]; meta?: PaginatedMeta }>("/v1/audit-logs", { params });
  },

  // Login Histories
  getLoginHistories: async (params?: Record<string, any>) => {
    return await api.get("/v1/system/login-histories", { params });
  },

  // Calendar Info
  getCalendarInfo: async (params?: Record<string, any>) => {
    return await api.get("/v1/system/calendar-info", { params });
  },

  // Settings
  getSettings: async () => {
    return await api.get<{ data: Record<string, any> }>("/v1/settings");
  },

  updateSettings: async (data: Record<string, any>) => {
    return await api.put("/v1/settings", data);
  },

  // Dashboard
  getDashboard: async () => {
    return await api.get<{ data: Record<string, any> }>("/v1/dashboard");
  },
};
