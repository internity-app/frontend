import { api } from "@/lib/api";
import { Leave, QueryParams, PaginatedResponse } from "@/types";
import { LeaveFormData, VerifyLeaveInput } from "@/schemas/student/leaveSchema";

export const leavesService = {
  updateLeave: async (id: number | string, data: FormData | LeaveFormData) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT');
    }
    return await api.post<Leave>(`/v1/student/leaves/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  createLeave: async (data: FormData | LeaveFormData) => {
    return await api.post<Leave>('/v1/student/leaves', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getPaginatedLeaves: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Leave>>(`/v1/student/leaves`, { params });
  },

  getLeaveById: async (id: number | string) => {
    return await api.get<Leave>(`/v1/student/leaves/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  verifyLeave: async (id: number | string, data: VerifyLeaveInput) => {
    return await api.post<Leave>(`/v1/student/leaves/${id}/verify`, data);
  },

  deleteLeave: async (id: number | string) => {
    return await api.delete<void>(`/v1/student/leaves/${id}`);
  },
};
