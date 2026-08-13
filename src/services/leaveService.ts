import { api } from "@/lib/api";

export const leaveService = {
  getPaginatedLeaves: async (params?: Record<string, unknown>) => {
    return await api.get(`/v1/student/leaves`, { params });
  },

  getLeaveById: async (id: number | string) => {
    return await api.get(`/v1/student/leaves/${id}`);
  },

  verifyLeave: async (id: number | string, data: { status: "Approved" | "Rejected" | "Pending" }) => {
    return await api.post(`/v1/student/leaves/${id}/verify`, data);
  },
};
