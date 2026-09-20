import { api } from "@/lib/api";
import { DailyReport, QueryParams, PaginatedMeta } from "@/types";
import { JournalValidationFormData, DailyReportFormData } from "@/schemas";

export const dailyReportsService = {
  getDailyReports: async (params?: QueryParams) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/student/daily-reports", { params });
  },

  getDailyReportDetail: async (id: number | string) => {
    return await api.get<DailyReport>(`/v1/student/daily-reports/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  validateDailyReport: async (id: number | string, data: JournalValidationFormData) => {
    return await api.post<DailyReport>(`/v1/student/daily-reports/${id}/verify`, data);
  },

  createDailyReport: async (data: DailyReportFormData) => {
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
      } else if (value !== undefined && value !== null && value !== "") {
        formData.append(key, String(value));
      }
    });

    return await api.post<DailyReport>('/v1/student/daily-reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  updateDailyReport: async (id: number | string, data: DailyReportFormData) => {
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
      } else if (value !== undefined && value !== null && value !== "") {
        formData.append(key, String(value));
      }
    });

    return await api.post<DailyReport>(`/v1/student/daily-reports/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  deleteDailyReport: async (id: number | string) => {
    return await api.delete<void>(`/v1/student/daily-reports/${id}`);
  },
};
