import { api } from "@/lib/api";
import { AssessmentTemplate, SchoolAssessment, CompanyAssessment, InternshipPlacement, PaginatedMeta, AssessmentRecap, AssessmentReport } from "@/types";

export const assessmentService = {
  // Company Assessment Templates
  getCompanyTemplates: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: AssessmentTemplate[]; meta?: PaginatedMeta }>("/v1/company/assessment-templates", { params });
  },

  getCompanyTemplateById: async (id: number | string) => {
    return await api.get<AssessmentTemplate>(`/v1/company/assessment-templates/${id}`);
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

  // School Assessment Templates
  getSchoolTemplates: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: AssessmentTemplate[]; meta?: PaginatedMeta }>("/v1/school/assessment-templates", { params });
  },

  getSchoolTemplateById: async (id: number | string) => {
    return await api.get<AssessmentTemplate>(`/v1/school/assessment-templates/${id}`);
  },

  createSchoolTemplate: async (data: Record<string, unknown>) => {
    return await api.post("/v1/school/assessment-templates", data);
  },

  updateSchoolTemplate: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/school/assessment-templates/${id}`, data);
  },

  deleteSchoolTemplate: async (id: number | string) => {
    return await api.delete(`/v1/school/assessment-templates/${id}`);
  },

  // School Assessments
  getSchoolAssessments: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: SchoolAssessment[]; meta?: PaginatedMeta }>("/v1/school/assessments", { params });
  },

  getSchoolAssessmentById: async (id: number | string) => {
    return await api.get<SchoolAssessment>(`/v1/school/assessments/${id}`);
  },

  createSchoolAssessment: async (data: Record<string, unknown>) => {
    return await api.post("/v1/school/assessments", data);
  },

  updateSchoolAssessment: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/school/assessments/${id}`, data);
  },

  // Company Assessments
  getCompanyAssessments: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: CompanyAssessment[]; meta?: PaginatedMeta }>("/v1/company/assessments", { params });
  },

  getCompanyAssessmentById: async (id: number | string) => {
    return await api.get<CompanyAssessment>(`/v1/company/assessments/${id}`);
  },

  createCompanyAssessment: async (data: Record<string, unknown>) => {
    return await api.post("/v1/company/assessments", data);
  },

  // Generic Assessments
  getAssessments: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: (SchoolAssessment | CompanyAssessment)[]; meta?: PaginatedMeta }>("/v1/school/assessments", { params });
  },

  submitAssessment: async (data: Record<string, unknown>) => {
    return await api.post("/v1/school/assessments", data);
  },

  // Grade Summary
  exportAssessmentsReport: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/reports/assessments/export", { params });
  },

  getGradeSummary: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/school/placements", { params });
  },

  getAssessmentReport: async (internshipPlacementId: number | string) => {
    return await api.get<AssessmentReport>("/v1/school/reports/assessments", {
      params: { internship_placement_id: internshipPlacementId },
    });
  },
};
