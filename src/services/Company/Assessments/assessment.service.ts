import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { AssessmentFormOptions, PlacementAssessment } from '@/types/School/Assessments/assessment';
import type {
  CompanyAssessmentFilterOptions,
  CompanyAssessmentFilters,
  CompanyAssessmentPayload,
} from '@/types/Company/Assessments/assessment';

export const CompanyAssessmentService = {
  getAssessments: async (params?: CompanyAssessmentFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<PlacementAssessment>>>('v1/company/assessments', { params });
    return response.data;
  },

  getAssessmentById: async (id: number) => {
    const response = await api.get<ApiResponse<PlacementAssessment>>(`v1/company/assessments/${id}`);
    return response.data;
  },

  getFormOptions: async (internshipPlacementId: number) => {
    const response = await api.get<ApiResponse<AssessmentFormOptions>>('v1/company/assessments/form-options', {
      params: { internship_placement_id: internshipPlacementId },
    });
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<CompanyAssessmentFilterOptions>>('v1/company/assessments/filter-options');
    return response.data;
  },

  submitAssessment: async (payload: CompanyAssessmentPayload) => {
    const response = await api.post<ApiResponse<PlacementAssessment>>('v1/company/assessments', payload);
    return response.data;
  },
};
