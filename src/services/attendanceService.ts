import { api } from "@/lib/api";
import { AttendanceRecord, PaginatedResponse, QueryParams, ApiResponse, AttendanceReport, ExportResponse } from "@/types";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";

export const attendanceService = {
  getAttendances: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AttendanceRecord>>("/v1/student/attendance", { params });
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
