import { api } from "@/lib/api";
import { DailyReport, WeeklyApproval, PaginatedMeta } from "@/types";

export const journalService = {
  getDailyReports: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/student/daily-reports", { params });
  },

  getJournalValidationList: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/student/daily-reports", { params });
  },

  validateDailyReport: async (id: number | string, data: Record<string, unknown>) => {
    return await api.post(`/v1/student/daily-reports/${id}/verify`, data);
  },

  getWeeklyApprovals: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: WeeklyApproval[]; meta?: PaginatedMeta }>("/v1/student/weekly-approvals", { params });
  },

  getWeeklyValidationList: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: WeeklyApproval[]; meta?: PaginatedMeta }>("/v1/student/weekly-approvals", { params });
  },

  validateWeeklyApproval: async (id: number | string, data: Record<string, unknown>) => {
    return await api.post(`/v1/student/weekly-approvals/${id}/sign`, data);
  },

  getJournalReport: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/school/reports/daily-reports", { params });
  },

  exportJournalReport: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/reports/daily-reports/export", { params });
  },
};
