import { QueryParams, PaginatedMeta, CompanyAssessment, CompanyAssessmentPayload } from "@/types";
import { api } from "@/lib/api";

export const assessmentsService = {
  getCompanyAssessments: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyAssessment[]; meta?: PaginatedMeta }>("/v1/company/assessments", { params });
  },
  getCompanyAssessmentById: async (id: number | string) => {
    return await api.get<CompanyAssessment>(`/v1/company/assessments/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createCompanyAssessment: async (data: CompanyAssessmentPayload) => {
    return await api.post<CompanyAssessment>("/v1/company/assessments", data);
  },
};
