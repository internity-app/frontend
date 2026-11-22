import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AssessmentTemplate,
  AssessmentTemplateFilters,
  AssessmentTemplateFormOptions,
  AssessmentTemplatePayload,
  AssessmentTemplateStatusPayload,
} from '@/types/School/AssessmentTemplates/assessmentTemplate';

export const AssessmentTemplateService = {
  getAssessmentTemplates: async (params?: AssessmentTemplateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AssessmentTemplate>>>('v1/school/assessment-templates', { params });
    return response.data;
  },

  getAssessmentTemplateById: async (id: number) => {
    const response = await api.get<ApiResponse<AssessmentTemplate>>(`v1/school/assessment-templates/${id}`);
    return response.data;
  },

  getFormOptions: async () => {
    const response = await api.get<ApiResponse<AssessmentTemplateFormOptions>>('v1/school/assessment-templates/form-options');
    return response.data;
  },

  createAssessmentTemplate: async (payload: AssessmentTemplatePayload) => {
    const response = await api.post<ApiResponse<AssessmentTemplate>>('v1/school/assessment-templates', payload);
    return response.data;
  },

  updateAssessmentTemplate: async (id: number, payload: AssessmentTemplatePayload | AssessmentTemplateStatusPayload) => {
    const response = await api.put<ApiResponse<AssessmentTemplate>>(`v1/school/assessment-templates/${id}`, payload);
    return response.data;
  },

  deleteAssessmentTemplate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/assessment-templates/${id}`);
    return response.data;
  }
};
