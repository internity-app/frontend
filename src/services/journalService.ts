import { api } from "@/lib/api";
import { DailyReport, WeeklyApproval, PaginatedResponse, ApiResponse, QueryParams, JournalReport, ExportResponse } from "@/types";
import { JournalValidationFormData, WeeklyValidationFormData } from "@/schemas";

export const journalService = {
  getDailyReports: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<DailyReport>>("/v1/student/daily-reports", { params });
  },

  getDailyReportDetail: async (id: number | string) => {
    return await api.get<ApiResponse<DailyReport>>(`/v1/student/daily-reports/${id}`);
  },

  validateDailyReport: async (id: number | string, data: JournalValidationFormData) => {
    return await api.post<ApiResponse<DailyReport>>(`/v1/student/daily-reports/${id}/verify`, data);
  },

  getWeeklyApprovals: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<WeeklyApproval>>("/v1/student/weekly-approvals", { params });
  },

  getWeeklyValidationList: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<WeeklyApproval>>("/v1/student/weekly-approvals", { params });
  },

  validateWeeklyApproval: async (id: number | string, data: WeeklyValidationFormData | Partial<WeeklyValidationFormData>) => {
    return await api.post<ApiResponse<WeeklyApproval>>(`/v1/student/weekly-approvals/${id}/sign`, data);
  },

  getWeeklyApprovalById: async (id: number | string) => {
    return await api.get<ApiResponse<WeeklyApproval>>(`/v1/student/weekly-approvals/${id}`);
  },

  getJournalReport: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<JournalReport>>("/v1/school/reports/daily-reports", { params });
  },

  exportJournalReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/daily-reports/export", { params });
  },

  createDailyReport: async (data: import("@/schemas").DailyReportFormData) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === "attachments") {
        if (value instanceof FileList) {
          Array.from(value).forEach((file) => {
            formData.append("attachments[]", file);
          });
        } else if (Array.isArray(value)) {
          value.forEach((file) => {
            formData.append("attachments[]", file);
          });
        }
      } else if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });

    return await api.post<ApiResponse<DailyReport>>('/v1/student/daily-reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  updateDailyReport: async (id: number | string, data: import("@/schemas").DailyReportFormData) => {
    const formData = new FormData();
    formData.append("_method", "PUT");
    Object.entries(data).forEach(([key, value]) => {
      if (key === "attachments") {
        if (value instanceof FileList) {
          Array.from(value).forEach((file) => {
            formData.append("attachments[]", file);
          });
        } else if (Array.isArray(value)) {
          value.forEach((file) => {
            formData.append("attachments[]", file);
          });
        }
      } else if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });

    return await api.post<ApiResponse<DailyReport>>(`/v1/student/daily-reports/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  deleteDailyReport: async (id: number | string) => {
    return await api.delete<ApiResponse<void>>(`/v1/student/daily-reports/${id}`);
  },
};




