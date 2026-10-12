import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  CompanyAssessment,
  CompanyAssessmentFilterOptions,
  CompanyAssessmentFilters,
  CompanyAssessmentPayload,
  CompanyAssessmentTemplateDetail,
} from '@/types/Company/Assessments/assessment';

export const CompanyAssessmentService = {
  getAssessments: async (params?: CompanyAssessmentFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CompanyAssessment>>>('v1/company/assessments', { params });
    return response.data;
  },

  getAssessmentById: async (id: number) => {
    const response = await api.get<ApiResponse<CompanyAssessment>>(`v1/company/assessments/${id}`);
    return response.data;
  },

  // Store bersifat updateOrCreate per penempatan (membuat sekaligus memperbarui)
  submitAssessment: async (payload: CompanyAssessmentPayload) => {
    const response = await api.post<ApiResponse<CompanyAssessment>>('v1/company/assessments', payload);
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<CompanyAssessmentFilterOptions>>('v1/company/assessments/filter-options');
    return response.data;
  },

  getTemplateById: async (id: number) => {
    const response = await api.get<ApiResponse<CompanyAssessmentTemplateDetail>>(`v1/company/assessment-templates/${id}`);
    return response.data;
  },
};
