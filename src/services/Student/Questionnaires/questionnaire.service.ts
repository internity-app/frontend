import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Questionnaire,
  QuestionnaireResponseResult,
  SubmitQuestionnaireResponsePayload,
} from '@/types/Student/Questionnaires/questionnaire';

export const StudentQuestionnaireService = {
  // QuestionnaireResponseController::index: kuesioner aktif perusahaan pada penempatan aktif siswa (tanpa paginasi)
  getQuestionnaires: async () => {
    const response = await api.get<ApiResponse<Questionnaire[]>>('v1/student/questionnaire-responses');
    return response.data;
  },

  getQuestionnaireById: async (id: number) => {
    const response = await api.get<ApiResponse<Questionnaire>>(`v1/student/questionnaire-responses/${id}`);
    return response.data;
  },

  submitQuestionnaire: async (payload: SubmitQuestionnaireResponsePayload) => {
    const response = await api.post<ApiResponse<QuestionnaireResponseResult>>('v1/student/questionnaire-responses', payload);
    return response.data;
  },
};
