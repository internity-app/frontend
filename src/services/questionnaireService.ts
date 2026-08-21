import { api } from "@/lib/api";
import { QuestionnairePayload, QueryParams, PaginatedMeta, CompanyQuestionnaire } from "@/types";

export const questionnaireService = {
  getQuestionnaires: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/company/questionnaires", { params });
  },

  getQuestionnaireById: async (id: number | string) => {
    return await api.get<{ data: CompanyQuestionnaire }>(`/v1/company/questionnaires/${id}`);
  },

  createQuestionnaire: async (data: QuestionnairePayload) => {
    return await api.post<{ data: CompanyQuestionnaire }>("/v1/company/questionnaires", data);
  },

  updateQuestionnaire: async (id: number | string, data: QuestionnairePayload) => {
    return await api.put<{ data: CompanyQuestionnaire }>(`/v1/company/questionnaires/${id}`, data);
  },

  deleteQuestionnaire: async (id: number | string) => {
    return await api.delete(`/v1/company/questionnaires/${id}`);
  },

  getStudentQuestionnaires: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/student/questionnaire-responses", { params });
  },

  getStudentQuestionnaireDetail: async (id: number | string) => {
    return await api.get<{ data: CompanyQuestionnaire }>(`/v1/student/questionnaire-responses/${id}`);
  },

  submitStudentQuestionnaire: async (data: unknown) => {
    return await api.post<{ data: CompanyQuestionnaire }>("/v1/student/questionnaire-responses", data);
  },
};
