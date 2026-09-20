import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, SchoolAssessment, SchoolAssessmentPayload } from "@/types";

export const assessmentsService = {
  getSchoolAssessments: async (params?: QueryParams) => {
    return await api.get<{ data: SchoolAssessment[]; meta?: PaginatedMeta }>("/v1/school/assessments", { params });
  },

  getSchoolAssessmentById: async (id: number | string) => {
    return await api.get<SchoolAssessment>(`/v1/school/assessments/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createSchoolAssessment: async (data: SchoolAssessmentPayload) => {
    return await api.post<SchoolAssessment>("/v1/school/assessments", data);
  },

  updateSchoolAssessment: async (id: number | string, data: SchoolAssessmentPayload) => {
    return await api.put<SchoolAssessment>(`/v1/school/assessments/${id}`, data);
  },

};
