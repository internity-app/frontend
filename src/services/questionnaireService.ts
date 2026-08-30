import { api } from "@/lib/api";
import { QuestionnairePayload, QueryParams, PaginatedMeta, CompanyQuestionnaire, SubmitQuestionnairePayload } from "@/types";

export const questionnaireService = {
  getQuestionnaires: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/company/questionnaires", { params });
  },

  getQuestionnaireById: async (id: number | string) => {
    return await api.get<CompanyQuestionnaire>(`/v1/company/questionnaires/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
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

  getStudentQuestionnaireDetail: async (id: number | string, params?: QueryParams) => {
    return await api.get<CompanyQuestionnaire>(`/v1/student/questionnaire-responses/${id}`, { params, headers: { "X-Show-Toast-On-Error": "true" } });
  },

  submitStudentQuestionnaire: async (data: SubmitQuestionnairePayload) => {
    return await api.post<{ data: CompanyQuestionnaire }>("/v1/student/questionnaire-responses", data);
  },
};
