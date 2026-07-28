import { api } from "@/lib/api";
import { AttendanceRecord, PaginatedMeta } from "@/types";

export const attendanceService = {
  getAttendances: async (params?: Record<string, any>) => {
    return await api.get<{ data: AttendanceRecord[]; meta?: PaginatedMeta }>("/v1/student/attendance", { params });
  },

  getAttendanceValidationList: async (params?: Record<string, any>) => {
    return await api.get<{ data: AttendanceRecord[]; meta?: PaginatedMeta }>("/v1/company/reports/attendances", { params });
  },

  verifyAttendance: async (id: number | string, data: Record<string, any>) => {
    return await api.post(`/v1/student/attendance/${id}/verify`, data);
  },

  forceCheckout: async (id: number | string, data?: Record<string, any>) => {
    return await api.post(`/v1/student/attendance/${id}/verify`, { ...data, check_out_time: "17:05", verification_status: "Approved" });
  },

  manualCheckin: async (data: any) => {
    return await api.post("/v1/student/attendance/manual", data);
  },

  getAttendanceReport: async (params?: Record<string, any>) => {
    return await api.get<{ data: any[]; meta?: PaginatedMeta }>("/v1/school/reports/attendances", { params });
  },

  exportAttendanceReport: async (params?: Record<string, any>) => {
    return await api.get("/v1/school/reports/attendance/export", { params });
  },
};
