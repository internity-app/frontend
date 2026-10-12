import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  DailyReport,
  DailyReportFilters,
  DailyReportPayload,
  UpdateDailyReportPayload,
  VerifyDailyReportPayload,
} from '@/types/Student/DailyReports/dailyReport';

// Field tulis jurnal. undefined dilewati (tidak diubah); null dikirim sebagai string kosong agar backend
// (ConvertEmptyStringsToNull) mengosongkan nilai lama. Backend hanya memperbarui key yang dikirim.
const toFormData = (payload: UpdateDailyReportPayload) => {
  const formData = new FormData();
  const { attachments, ...fields } = payload;

  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    formData.append(key, value === null ? '' : String(value));
  }
  for (const file of attachments ?? []) {
    formData.append('attachments[]', file);
  }
  return formData;
};

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export const StudentDailyReportService = {
  // DailyReportController::index -> paginator dibungkus ->response()->getData(true)
  getDailyReports: async (params?: DailyReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<DailyReport>>>('v1/student/daily-reports', { params });
    return response.data;
  },

  getDailyReportById: async (id: number) => {
    const response = await api.get<ApiResponse<DailyReport>>(`v1/student/daily-reports/${id}`);
    return response.data;
  },

  createDailyReport: async (payload: DailyReportPayload) => {
    const response = await api.post<ApiResponse<DailyReport>>('v1/student/daily-reports', toFormData(payload), MULTIPART);
    return response.data;
  },

  // PHP tidak membaca multipart pada PUT, jadi pembaruan dikirim sebagai POST dengan _method=PUT (method spoofing Laravel)
  updateDailyReport: async (id: number, payload: UpdateDailyReportPayload) => {
    const formData = toFormData(payload);
    formData.append('_method', 'PUT');
    const response = await api.post<ApiResponse<DailyReport>>(`v1/student/daily-reports/${id}`, formData, MULTIPART);
    return response.data;
  },

  deleteDailyReport: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/student/daily-reports/${id}`);
    return response.data;
  },

  verifyDailyReport: async (id: number, payload: VerifyDailyReportPayload) => {
    const response = await api.post<ApiResponse<DailyReport>>(`v1/student/daily-reports/${id}/verify`, payload);
    return response.data;
  },
};
