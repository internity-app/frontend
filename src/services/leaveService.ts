import { api } from "@/lib/api";

export const leaveService = {
  getPaginatedLeaves: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/student/leaves", { params });
  },

  verifyLeave: async (id: number | string, data: { status: "Approved" | "Rejected" | "Pending" }) => {
    return await api.post(`/v1/student/leaves/${id}/verify`, data);
  },
};
