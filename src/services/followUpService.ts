import { api } from "@/lib/api";

export const followUpService = {
  getSchoolFollowUps: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/follow-ups", { params });
  },

  getSchoolFollowUpById: async (id: number | string) => {
    return await api.get(`/v1/school/follow-ups/${id}`);
  },

  createSchoolFollowUp: async (data: Record<string, unknown>) => {
    return await api.post("/v1/school/follow-ups", data);
  },

  updateSchoolFollowUp: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/school/follow-ups/${id}`, data);
  },

  deleteSchoolFollowUp: async (id: number | string) => {
    return await api.delete(`/v1/school/follow-ups/${id}`);
  },
};
