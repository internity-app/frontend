import { api } from "@/lib/api";

export const questionnaireService = {
  getQuestionnaires: async (params?: Record<string, any>) => {
    return await api.get("/v1/company/questionnaires", { params });
  },

  getQuestionnaireById: async (id: number | string) => {
    return await api.get(`/v1/company/questionnaires/${id}`);
  },

  createQuestionnaire: async (data: Record<string, any>) => {
    return await api.post("/v1/company/questionnaires", data);
  },

  updateQuestionnaire: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/company/questionnaires/${id}`, data);
  },

  deleteQuestionnaire: async (id: number | string) => {
    return await api.delete(`/v1/company/questionnaires/${id}`);
  },

  getQuestionnaireResponses: async (id: number | string) => {
    return await api.get(`/v1/company/questionnaires/${id}/responses`);
  },
};
