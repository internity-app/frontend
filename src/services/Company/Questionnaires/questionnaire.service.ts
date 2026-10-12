import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Questionnaire, QuestionnaireFilters, QuestionnairePayload } from '@/types/Company/Questionnaires/questionnaire';

export const QuestionnaireService = {
  getQuestionnaires: async (params?: QuestionnaireFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Questionnaire>>>('v1/company/questionnaires', { params });
    return response.data;
  },

  getQuestionnaireById: async (id: number) => {
    const response = await api.get<ApiResponse<Questionnaire>>(`v1/company/questionnaires/${id}`);
    return response.data;
  },

  createQuestionnaire: async (payload: QuestionnairePayload) => {
    const response = await api.post<ApiResponse<Questionnaire>>('v1/company/questionnaires', payload);
    return response.data;
  },

  updateQuestionnaire: async (id: number, payload: Partial<QuestionnairePayload>) => {
    const response = await api.put<ApiResponse<Questionnaire>>(`v1/company/questionnaires/${id}`, payload);
    return response.data;
  },

  deleteQuestionnaire: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/questionnaires/${id}`);
    return response.data;
  },
};
