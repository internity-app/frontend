import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Assessment, AssessmentFilters, AssessmentPayload } from '@/types/School/Assessments/assessment';

export const AssessmentService = {
  getAssessments: async (params?: AssessmentFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Assessment>>>('v1/school/assessments', { params });
    return response.data;
  },

  getAssessmentById: async (id: number) => {
    const response = await api.get<ApiResponse<Assessment>>(`v1/school/assessments/${id}`);
    return response.data;
  },

  submitAssessment: async (payload: AssessmentPayload) => {
    const response = await api.post<ApiResponse<Assessment>>('v1/school/assessments', payload);
    return response.data;
  },

  updateAssessment: async (id: number, payload: AssessmentPayload) => {
    const response = await api.put<ApiResponse<Assessment>>(`v1/school/assessments/${id}`, payload);
    return response.data;
  }
};
