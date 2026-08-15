import { api } from "@/lib/api";
import { QuestionnairePayload } from "@/types";

export const questionnaireService = {
  getQuestionnaires: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/company/questionnaires", { params });
  },

  getQuestionnaireById: async (id: number | string) => {
    return await api.get(`/v1/company/questionnaires/${id}`);
  },

  createQuestionnaire: async (data: QuestionnairePayload) => {
    return await api.post("/v1/company/questionnaires", data);
  },

  updateQuestionnaire: async (id: number | string, data: QuestionnairePayload) => {
    return await api.put(`/v1/company/questionnaires/${id}`, data);
  },

  deleteQuestionnaire: async (id: number | string) => {
    return await api.delete(`/v1/company/questionnaires/${id}`);
  },
};
