import { api } from "@/lib/api";
import { QueryParams, PaginatedResponse, ApiResponse } from "@/types";
import { Leave } from "@/types/attendance";

export const leaveService = {
  getPaginatedLeaves: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Leave>>(`/v1/student/leaves`, { params });
  },

  getLeaveById: async (id: number | string) => {
    return await api.get<Leave>(`/v1/student/leaves/${id}`);
  },

  verifyLeave: async (id: number | string, data: { status: "Approved" | "Rejected" | "Pending" }) => {
    return await api.post<ApiResponse<Leave>>(`/v1/student/leaves/${id}/verify`, data);
  },
};
