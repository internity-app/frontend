import { api } from "@/lib/api";
import { QueryParams, PaginatedResponse, Leave, LeavePayload, VerifyLeavePayload } from "@/types";

export const leaveService = {
  getLeaveDetail: async (id: number | string) => {
    return await api.get<Leave>(`/v1/student/leaves/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  updateLeave: async (id: number | string, data: FormData | LeavePayload) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT');
    }
    return await api.post<Leave>(`/v1/student/leaves/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  createLeave: async (data: FormData | LeavePayload) => {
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

  verifyLeave: async (id: number | string, data: VerifyLeavePayload) => {
    return await api.post<Leave>(`/v1/student/leaves/${id}/verify`, data);
  },

  deleteLeave: async (id: number | string) => {
    return await api.delete<void>(`/v1/student/leaves/${id}`);
  },
};






