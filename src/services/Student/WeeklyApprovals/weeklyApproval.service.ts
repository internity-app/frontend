import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  SignWeeklyApprovalPayload,
  WeeklyApproval,
  WeeklyApprovalFilterOptions,
  WeeklyApprovalFilterOptionsParams,
  WeeklyApprovalFilters,
} from '@/types/Student/WeeklyApprovals/weeklyApproval';

export const WeeklyApprovalService = {
  // WeeklyApprovalController::index -> paginator dibungkus ->response()->getData(true)
  getWeeklyApprovals: async (params?: WeeklyApprovalFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<WeeklyApproval>>>('v1/student/weekly-approvals', { params });
    return response.data;
  },

  getFilterOptions: async (params?: WeeklyApprovalFilterOptionsParams) => {
    const response = await api.get<ApiResponse<WeeklyApprovalFilterOptions>>('v1/student/weekly-approvals/filter-options', { params });
    return response.data;
  },

  getWeeklyApprovalById: async (id: number) => {
    const response = await api.get<ApiResponse<WeeklyApproval>>(`v1/student/weekly-approvals/${id}`);
    return response.data;
  },

  // Menandatangani menyetujui seluruh kegiatan minggu tersebut. Berkas opsional (default: tanda tangan tersimpan).
  signWeeklyApproval: async (id: number, payload: SignWeeklyApprovalPayload) => {
    const formData = new FormData();
    if (payload.signature_file) formData.append('signature_file', payload.signature_file);

    const response = await api.post<ApiResponse<WeeklyApproval>>(`v1/student/weekly-approvals/${id}/sign`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
