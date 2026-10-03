import { api } from "@/lib/api";
import {
  AttendanceRecord,
  PaginatedResponse,
  QueryParams,
  TodayAttendanceResponse,
  CheckInPayload,
  CheckOutPayload,
  VerifyAttendancePayload,
  ForceCheckoutPayload,
  ManualAttendancePayload,
} from "@/types";

export const attendancesService = {
  getAttendances: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AttendanceRecord>>("/v1/student/attendance", { params });
  },

  getAttendanceById: async (id: number | string) => {
    return await api.get<AttendanceRecord>(`/v1/student/attendance/${id}`);
  },

  checkIn: async (data: FormData | CheckInPayload) => {
    return await api.post<AttendanceRecord>("/v1/student/attendance/check-in", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  checkOut: async (data: FormData | CheckOutPayload) => {
    return await api.post<AttendanceRecord>("/v1/student/attendance/check-out", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  getToday: async () => {
    return await api.get<TodayAttendanceResponse>("/v1/student/attendance/today");
  },

  verifyAttendance: async (id: number | string, data: VerifyAttendancePayload) => {
    return await api.post<AttendanceRecord>(`/v1/student/attendance/${id}/verify`, data);
  },

  forceCheckout: async (id: number | string, data: ForceCheckoutPayload) => {
    return await api.post<AttendanceRecord>(`/v1/student/attendance/${id}/verify`, { ...data, verification_status: "Approved" });
  },

  manualCheckin: async (data: ManualAttendancePayload) => {
    return await api.post<AttendanceRecord>("/v1/student/attendance/manual", data);
  },
};
