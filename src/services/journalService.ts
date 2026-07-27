import { api } from "@/lib/api";
import { DailyReport, WeeklyApproval, PaginatedMeta } from "@/types";

export const journalService = {
  getDailyReports: async (params?: Record<string, any>) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/daily-reports", { params });
  },

  getJournalValidationList: async (params?: Record<string, any>) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/company/validate-journal", { params });
  },

  validateDailyReport: async (id: number | string, data: Record<string, any>) => {
    return await api.post(`/v1/company/validate-journal/${id}`, data);
  },

  getWeeklyApprovals: async (params?: Record<string, any>) => {
    return await api.get<{ data: WeeklyApproval[]; meta?: PaginatedMeta }>("/v1/weekly-approvals", { params });
  },

  getWeeklyValidationList: async (params?: Record<string, any>) => {
    return await api.get<{ data: WeeklyApproval[]; meta?: PaginatedMeta }>("/v1/company/validate-weekly", { params });
  },

  validateWeeklyApproval: async (id: number | string, data: { company_status: string; notes?: string }) => {
    return await api.post(`/v1/company/validate-weekly/${id}`, data);
  },

  getJournalReport: async (params?: Record<string, any>) => {
    return await api.get("/v1/reports/journal", { params, responseType: "blob" });
  },
};
