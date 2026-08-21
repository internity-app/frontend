import { api } from "@/lib/api";
import { AttendanceRecord, PaginatedResponse, QueryParams, ApiResponse, AttendanceReport, ExportResponse, TodayAttendanceResponse } from "@/types";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";

export const attendanceService = {
  getAttendances: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AttendanceRecord>>("/v1/student/attendance", { params });
  },

  checkIn: async (data: FormData) => {
    return await api.post<ApiResponse<AttendanceRecord>>("/v1/student/attendance/check-in", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  checkOut: async (data: FormData) => {
    return await api.post<ApiResponse<AttendanceRecord>>("/v1/student/attendance/check-out", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  getToday: async () => {
    return await api.get<ApiResponse<TodayAttendanceResponse>>("/v1/student/attendance/today");
  },

  verifyAttendance: async (id: number | string, data: VerifyAttendanceFormData) => {
    return await api.post<ApiResponse<AttendanceRecord>>(`/v1/student/attendance/${id}/verify`, data);
  },

  forceCheckout: async (id: number | string, data: ForceCheckoutFormData) => {
    return await api.post<ApiResponse<AttendanceRecord>>(`/v1/student/attendance/${id}/verify`, { ...data, verification_status: "Approved" });
  },

  manualCheckin: async (data: ManualAttendanceFormData) => {
    return await api.post<ApiResponse<AttendanceRecord>>("/v1/student/attendance/manual", data);
  },

  getAttendanceReport: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AttendanceReport>>("/v1/school/reports/attendances", { params });
  },

  exportAttendanceReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/attendance/export", { params });
  },
};
