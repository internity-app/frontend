import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  CompanyAssessmentTemplate,
  CompanyAssessmentTemplateFilters,
  CompanyAssessmentTemplatePayload,
  UpdateCompanyAssessmentTemplatePayload
} from '@/types/Company/AssessmentTemplates/assessmentTemplate';

export const CompanyAssessmentTemplateService = {
  getTemplates: async (params?: CompanyAssessmentTemplateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CompanyAssessmentTemplate>>>('v1/company/assessment-templates', { params });
    return response.data;
  },

  getTemplateById: async (id: number) => {
    const response = await api.get<ApiResponse<CompanyAssessmentTemplate>>(`v1/company/assessment-templates/${id}`);
    return response.data;
  },

  createTemplate: async (payload: CompanyAssessmentTemplatePayload) => {
    const response = await api.post<ApiResponse<CompanyAssessmentTemplate>>('v1/company/assessment-templates', payload);
    return response.data;
  },

  updateTemplate: async (id: number, payload: UpdateCompanyAssessmentTemplatePayload) => {
    const response = await api.put<ApiResponse<CompanyAssessmentTemplate>>(`v1/company/assessment-templates/${id}`, payload);
    return response.data;
  },

  deleteTemplate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/assessment-templates/${id}`);
    return response.data;
  }
};
