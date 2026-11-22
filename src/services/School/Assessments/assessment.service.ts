import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AssessmentFilters,
  AssessmentFormOptions,
  CorrectAssessmentPayload,
  PlacementAssessment,
  SubmitAssessmentPayload,
} from '@/types/School/Assessments/assessment';

export const AssessmentService = {
  getAssessments: async (params?: AssessmentFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<PlacementAssessment>>>('v1/school/assessments', { params });
    return response.data;
  },

  getAssessmentById: async (id: number) => {
    const response = await api.get<ApiResponse<PlacementAssessment>>(`v1/school/assessments/${id}`);
    return response.data;
  },

  getFormOptions: async (internshipPlacementId: number) => {
    const response = await api.get<ApiResponse<AssessmentFormOptions>>('v1/school/assessments/form-options', {
      params: { internship_placement_id: internshipPlacementId },
    });
    return response.data;
  },

  submitAssessment: async (payload: SubmitAssessmentPayload) => {
    const response = await api.post<ApiResponse<PlacementAssessment>>('v1/school/assessments', payload);
    return response.data;
  },

  correctAssessment: async (id: number, payload: CorrectAssessmentPayload) => {
    const response = await api.put<ApiResponse<PlacementAssessment>>(`v1/school/assessments/${id}`, payload);
    return response.data;
  }
};
