import { api } from "@/lib/api";
import {
  SchoolAssessmentTemplate,
  CompanyAssessmentTemplate, 
  SchoolAssessment, 
  CompanyAssessment, 
  InternshipPlacement, 
  PaginatedMeta, 
  AssessmentReport,
  QueryParams,
  SchoolAssessmentTemplatePayload,
  CompanyAssessmentTemplatePayload,
  SchoolAssessmentPayload,
  CompanyAssessmentPayload,
  SubmitAssessmentPayload,
  ExportResponse,
  GradeRule,
  GradeRulePayload
} from "@/types";

export const assessmentService = {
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

  getCompanyAssessments: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyAssessment[]; meta?: PaginatedMeta }>("/v1/company/assessments", { params });
  },

  getCompanyAssessmentById: async (id: number | string) => {
    return await api.get<CompanyAssessment>(`/v1/company/assessments/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createCompanyAssessment: async (data: CompanyAssessmentPayload) => {
    return await api.post<CompanyAssessment>("/v1/company/assessments", data);
  },

  getAssessments: async (params?: QueryParams) => {
    return await api.get<{ data: (SchoolAssessment | CompanyAssessment)[]; meta?: PaginatedMeta }>("/v1/school/assessments", { params });
  },

  submitAssessment: async (data: SubmitAssessmentPayload) => {
    return await api.post<AssessmentReport>("/v1/school/assessments", data);
  },

  exportAssessmentsReport: async (params?: QueryParams) => {
    return await api.get<Blob>("/v1/school/reports/assessments/export", { params, responseType: "blob" });
  },

  exportStudentSummary: async (studentId: number | string) => {
    return await api.get<ExportResponse>(`/v1/school/reports/students/${studentId}`);
  },

  getGradeSummary: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/school/placements", { params });
  },

  getAssessmentReport: async (internshipPlacementId: number | string) => {
    return await api.get<AssessmentReport>("/v1/school/reports/assessments", {
      params: { internship_placement_id: internshipPlacementId },
    });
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
