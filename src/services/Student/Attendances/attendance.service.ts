import api from '@/lib/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse, BulkResult, DownloadedFile } from '@/types/api';
import type {
  Attendance,
  AttendanceExportPdfParams,
  BulkVerifyAttendancePayload,
  AttendanceFilterOptions,
  AttendanceFilterOptionsParams,
  AttendanceFilters,
  CheckInPayload,
  CheckOutPayload,
  ManualAttendancePayload,
  TodayAttendance,
  TodayAttendanceParams,
  VerifyAttendancePayload,
} from '@/types/Student/Attendances/attendance';

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

const toFormData = (payload: CheckInPayload | CheckOutPayload) => {
  const formData = new FormData();
  if (payload.internship_placement_id) formData.append('internship_placement_id', String(payload.internship_placement_id));
  formData.append('latitude', String(payload.latitude));
  formData.append('longitude', String(payload.longitude));
  formData.append('is_mock_location', payload.is_mock_location ? '1' : '0');
  formData.append('selfie_image', payload.selfie_image);
  if (payload.notes) formData.append('notes', payload.notes);
  if ('attendance_location' in payload) formData.append('attendance_location', payload.attendance_location);
  if (payload.session_type) formData.append('session_type', payload.session_type);
  if ('is_overtime_declared' in payload && payload.is_overtime_declared) {
    formData.append('is_overtime_declared', '1');
    if (payload.overtime_notes) formData.append('overtime_notes', payload.overtime_notes);
  }
  return formData;
};

export const AttendanceService = {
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

  getToday: async (params?: TodayAttendanceParams) => {
    const response = await api.get<ApiResponse<TodayAttendance | null>>('v1/student/attendance/today', { params });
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

  bulkVerifyAttendances: async (payload: BulkVerifyAttendancePayload) => {
    const response = await api.post<ApiResponse<BulkResult>>('v1/student/attendance/bulk-verify', payload);
    return response.data;
  },

  storeManual: async (payload: ManualAttendancePayload) => {
    const response = await api.post<ApiResponse<Attendance>>('v1/student/attendance/manual', payload);
    return response.data;
  },

  exportPdf: async (params: AttendanceExportPdfParams): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/student/attendance/export-pdf', { params, responseType: 'blob' });
      return toDownloadedFile(response, 'Rekap_Presensi.pdf');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },
};
