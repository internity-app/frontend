import { api } from "@/lib/api";
import { AttendanceReport, DailyReport, PaginatedMeta, QueryParams } from "@/types";

export const reportsService = {
  getCompanyAttendanceReport: async (params?: QueryParams) => {
    return await api.get<{ data: AttendanceReport[]; meta?: PaginatedMeta }>("/v1/company/reports/attendances", { params });
  },
  getCompanyDailyReport: async (params?: QueryParams) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/company/reports/daily-reports", { params });
  }
};
