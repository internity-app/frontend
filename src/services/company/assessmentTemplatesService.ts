import { QueryParams, PaginatedMeta, CompanyAssessmentTemplate, CompanyAssessmentTemplatePayload } from "@/types";
import { api } from "@/lib/api";

export const assessmentTemplatesService = {
  getCompanyTemplates: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyAssessmentTemplate[]; meta?: PaginatedMeta }>("/v1/company/assessment-templates", { params });
  },
  getCompanyTemplateById: async (id: number | string) => {
    return await api.get<CompanyAssessmentTemplate>(`/v1/company/assessment-templates/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createCompanyTemplate: async (data: CompanyAssessmentTemplatePayload) => {
    return await api.post<CompanyAssessmentTemplate>("/v1/company/assessment-templates", data);
  },
  updateCompanyTemplate: async (id: number | string, data: CompanyAssessmentTemplatePayload) => {
    return await api.put<CompanyAssessmentTemplate>(`/v1/company/assessment-templates/${id}`, data);
  },
  deleteCompanyTemplate: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/assessment-templates/${id}`);
  },
};
