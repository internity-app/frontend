import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Questionnaire,
  QuestionnaireResponseResult,
  StudentQuestionnaireParams,
  SubmitQuestionnaireResponsePayload,
} from '@/types/Student/Questionnaires/questionnaire';

export const StudentQuestionnaireService = {
  getQuestionnaires: async () => {
    const response = await api.get<ApiResponse<Questionnaire[]>>('v1/student/questionnaire-responses');
    return response.data;
  },

  getQuestionnaireById: async (id: number, params?: StudentQuestionnaireParams) => {
    const response = await api.get<ApiResponse<Questionnaire>>(`v1/student/questionnaire-responses/${id}`, { params });
    return response.data;
  },

  submitQuestionnaire: async (payload: SubmitQuestionnaireResponsePayload) => {
    const response = await api.post<ApiResponse<QuestionnaireResponseResult>>('v1/student/questionnaire-responses', payload);
    return response.data;
  },

  updateQuestionnaire: async (payload: SubmitQuestionnaireResponsePayload) => {
    const response = await api.patch<ApiResponse<QuestionnaireResponseResult>>('v1/student/questionnaire-responses', payload);
    return response.data;
  },
};
