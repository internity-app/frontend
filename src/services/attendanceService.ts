import { api } from "@/lib/api";
import { AttendanceRecord, PaginatedMeta } from "@/types";

export const attendanceService = {
  getAttendances: async (params?: Record<string, any>) => {
    return await api.get<{ data: AttendanceRecord[]; meta?: PaginatedMeta }>("/v1/attendances", { params });
  },

  getAttendanceValidationList: async (params?: Record<string, any>) => {
    return await api.get<{ data: AttendanceRecord[]; meta?: PaginatedMeta }>("/v1/company/validate-attendance", { params });
  },

  verifyAttendance: async (id: number | string, data: { verification_status: string; notes?: string }) => {
    return await api.post(`/v1/company/validate-attendance/${id}`, data);
  },

  forceCheckout: async (id: number | string, data?: { notes?: string }) => {
    return await api.post(`/v1/company/validate-attendance/${id}/force-checkout`, data);
  },

  manualCheckin: async (data: any) => {
    return await api.post("/v1/company/validate-attendance/manual", data);
  },

  getAttendanceReport: async (params?: Record<string, any>) => {
    return await api.get("/v1/reports/attendance", { params, responseType: "blob" });
  },
};
