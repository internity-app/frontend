import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, SchoolAssessmentTemplate, SchoolAssessmentTemplatePayload, GradeRule, GradeRulePayload } from "@/types";

export const assessmentTemplatesService = {
  getSchoolTemplates: async (params?: QueryParams) => {
    return await api.get<{ data: SchoolAssessmentTemplate[]; meta?: PaginatedMeta }>("/v1/school/assessment-templates", { params });
  },

  getSchoolTemplateById: async (id: number | string) => {
    return await api.get<SchoolAssessmentTemplate>(`/v1/school/assessment-templates/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createSchoolTemplate: async (data: SchoolAssessmentTemplatePayload) => {
    return await api.post<SchoolAssessmentTemplate>("/v1/school/assessment-templates", data);
  },

  updateSchoolTemplate: async (id: number | string, data: SchoolAssessmentTemplatePayload) => {
    return await api.put<SchoolAssessmentTemplate>(`/v1/school/assessment-templates/${id}`, data);
  },

  deleteSchoolTemplate: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/assessment-templates/${id}`);
  },

  getGradeRules: async (params?: QueryParams) => {
    return await api.get<{ data: GradeRule[]; meta?: PaginatedMeta }>("/v1/school/grade-rules", { params });
  },

  getGradeRuleById: async (id: number | string) => {
    return await api.get<GradeRule>(`/v1/school/grade-rules/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createGradeRule: async (data: GradeRulePayload) => {
    return await api.post<GradeRule>("/v1/school/grade-rules", data);
  },

  updateGradeRule: async (id: number | string, data: Partial<GradeRulePayload>) => {
    return await api.put<GradeRule>(`/v1/school/grade-rules/${id}`, data);
  },

  deleteGradeRule: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/grade-rules/${id}`);
  },

};
