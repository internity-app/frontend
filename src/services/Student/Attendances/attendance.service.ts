import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  Attendance,
  AttendanceFilterOptions,
  AttendanceFilterOptionsParams,
  AttendanceFilters,
  CheckInPayload,
  CheckOutPayload,
  ManualAttendancePayload,
  TodayAttendance,
  VerifyAttendancePayload,
} from '@/types/Student/Attendances/attendance';

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

const toFormData = (payload: CheckInPayload | CheckOutPayload) => {
  const formData = new FormData();
  formData.append('latitude', String(payload.latitude));
  formData.append('longitude', String(payload.longitude));
  formData.append('is_mock_location', payload.is_mock_location ? '1' : '0');
  formData.append('selfie_image', payload.selfie_image);
  if (payload.notes) formData.append('notes', payload.notes);
  if ('attendance_location' in payload) formData.append('attendance_location', payload.attendance_location);
  return formData;
};

export const AttendanceService = {
  // AttendanceController::index -> paginator dibungkus ->response()->getData(true)
  getAttendances: async (params?: AttendanceFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Attendance>>>('v1/student/attendance', { params });
    return response.data;
  },

  getAttendanceById: async (id: number) => {
    const response = await api.get<ApiResponse<Attendance>>(`v1/student/attendance/${id}`);
    return response.data;
  },

  getFilterOptions: async (params?: AttendanceFilterOptionsParams) => {
    const response = await api.get<ApiResponse<AttendanceFilterOptions>>('v1/student/attendance/filter-options', { params });
    return response.data;
  },

  // `data` bernilai null bila tidak ada penempatan aktif
  getToday: async () => {
    const response = await api.get<ApiResponse<TodayAttendance | null>>('v1/student/attendance/today');
    return response.data;
  },

  checkIn: async (payload: CheckInPayload) => {
    const response = await api.post<ApiResponse<Attendance>>('v1/student/attendance/check-in', toFormData(payload), MULTIPART);
    return response.data;
  },

  checkOut: async (payload: CheckOutPayload) => {
    const response = await api.post<ApiResponse<Attendance>>('v1/student/attendance/check-out', toFormData(payload), MULTIPART);
    return response.data;
  },

  verifyAttendance: async (id: number, payload: VerifyAttendancePayload) => {
    const response = await api.post<ApiResponse<null>>(`v1/student/attendance/${id}/verify`, payload);
    return response.data;
  },

  storeManual: async (payload: ManualAttendancePayload) => {
    const response = await api.post<ApiResponse<Attendance>>('v1/student/attendance/manual', payload);
    return response.data;
  },
};
