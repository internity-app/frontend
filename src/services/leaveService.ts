import { api } from "@/lib/api";
import { QueryParams, PaginatedResponse, ApiResponse } from "@/types";
import { Leave } from "@/types";

export const leaveService = {
  getLeaveDetail: async (id: number | string) => {
    return await api.get<ApiResponse<Leave>>(`/v1/student/leaves/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  updateLeave: async (id: number | string, data: FormData) => {
    data.append('_method', 'PUT');
    return await api.post<ApiResponse<Leave>>(`/v1/student/leaves/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  createLeave: async (data: FormData) => {
    return await api.post<ApiResponse<Leave>>('/v1/student/leaves', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getPaginatedLeaves: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Leave>>(`/v1/student/leaves`, { params });
  },

  getLeaveById: async (id: number | string) => {
    return await api.get<ApiResponse<Leave>>(`/v1/student/leaves/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  verifyLeave: async (id: number | string, data: { status: "Approved" | "Rejected" | "Pending" }) => {
    return await api.post<ApiResponse<Leave>>(`/v1/student/leaves/${id}/verify`, data);
  },

  deleteLeave: async (id: number | string) => {
    return await api.delete<ApiResponse<null>>(`/v1/student/leaves/${id}`);
  },
};






