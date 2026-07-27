import { api } from "@/lib/api";
import { AssessmentTemplate, PaginatedMeta } from "@/types";

export const assessmentService = {
  getCompanyTemplates: async (params?: Record<string, any>) => {
    return await api.get<{ data: AssessmentTemplate[]; meta?: PaginatedMeta }>("/v1/company/assessment-templates", { params });
  },

  createCompanyTemplate: async (data: Partial<AssessmentTemplate>) => {
    return await api.post("/v1/company/assessment-templates", data);
  },

  updateCompanyTemplate: async (id: number | string, data: Partial<AssessmentTemplate>) => {
    return await api.put(`/v1/company/assessment-templates/${id}`, data);
  },

  deleteCompanyTemplate: async (id: number | string) => {
    return await api.delete(`/v1/company/assessment-templates/${id}`);
  },

  getSchoolTemplates: async (params?: Record<string, any>) => {
    return await api.get<{ data: AssessmentTemplate[]; meta?: PaginatedMeta }>("/v1/school-assessment-templates", { params });
  },

  createSchoolTemplate: async (data: Record<string, any>) => {
    return await api.post("/v1/school-assessment-templates", data);
  },

  updateSchoolTemplate: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/school-assessment-templates/${id}`, data);
  },

  deleteSchoolTemplate: async (id: number | string) => {
    return await api.delete(`/v1/school-assessment-templates/${id}`);
  },

  getAssessments: async (params?: Record<string, any>) => {
    return await api.get<{ data: any[]; meta?: PaginatedMeta }>("/v1/assessments", { params });
  },

  submitAssessment: async (data: Record<string, any>) => {
    return await api.post("/v1/assessments", data);
  },

  getGradeSummary: async (params?: Record<string, any>) => {
    return await api.get("/v1/grade-summary", { params, responseType: "blob" });
  },
};
