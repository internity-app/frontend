import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Leave, LeaveFilters, LeavePayload, UpdateLeavePayload, VerifyLeavePayload } from '@/types/Student/Leaves/leave';

const toFormData = (payload: UpdateLeavePayload) => {
  const formData = new FormData();
  const { attachment_file, ...fields } = payload;

  // undefined dilewati (tidak diubah); null dikirim sebagai string kosong agar backend mengosongkan nilai lama
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    formData.append(key, value === null ? '' : String(value));
  }
  if (attachment_file) formData.append('attachment_file', attachment_file);
  return formData;
};

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export const StudentLeaveService = {
  // LeaveController::index -> paginator dibungkus ->response()->getData(true)
  getLeaves: async (params?: LeaveFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Leave>>>('v1/student/leaves', { params });
    return response.data;
  },

  getLeaveById: async (id: number) => {
    const response = await api.get<ApiResponse<Leave>>(`v1/student/leaves/${id}`);
    return response.data;
  },

  createLeave: async (payload: LeavePayload) => {
    const response = await api.post<ApiResponse<Leave>>('v1/student/leaves', toFormData(payload), MULTIPART);
    return response.data;
  },

  // Multipart tidak terbaca pada PUT di PHP, jadi dikirim sebagai POST dengan _method=PUT
  updateLeave: async (id: number, payload: UpdateLeavePayload) => {
    const formData = toFormData(payload);
    formData.append('_method', 'PUT');
    const response = await api.post<ApiResponse<Leave>>(`v1/student/leaves/${id}`, formData, MULTIPART);
    return response.data;
  },

  deleteLeave: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/student/leaves/${id}`);
    return response.data;
  },

  verifyLeave: async (id: number, payload: VerifyLeavePayload) => {
    const response = await api.post<ApiResponse<Leave>>(`v1/student/leaves/${id}/verify`, payload);
    return response.data;
  },
};
