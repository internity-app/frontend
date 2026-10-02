import { api } from "@/lib/api";
import { QuestionnairePayload, QueryParams, PaginatedMeta, CompanyQuestionnaire } from "@/types";

export const questionnairesService = {
  getCompanyQuestionnaires: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/company/questionnaires", { params });
  },
  getCompanyQuestionnaireById: async (id: number | string) => {
    return await api.get<CompanyQuestionnaire>(`/v1/company/questionnaires/${id}`);
  },
  createCompanyQuestionnaire: async (data: QuestionnairePayload) => {
    return await api.post<CompanyQuestionnaire>("/v1/company/questionnaires", data);
  },
  updateCompanyQuestionnaire: async (id: number | string, data: QuestionnairePayload) => {
    return await api.put<CompanyQuestionnaire>(`/v1/company/questionnaires/${id}`, data);
  },
  deleteCompanyQuestionnaire: async (id: number | string) => {
    return await api.delete(`/v1/company/questionnaires/${id}`);
  },
};
