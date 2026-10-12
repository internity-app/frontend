import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Feedback,
  FeedbackResponse,
  StudentFeedbackParams,
  SubmitFeedbackResponsePayload,
} from '@/types/Student/Feedbacks/feedback';

export const StudentFeedbackService = {
  // StudentFeedbackResponseController::index: FeedbackResource::collection tanpa paginasi
  getFeedbacks: async (params?: StudentFeedbackParams) => {
    const response = await api.get<ApiResponse<Feedback[]>>('v1/student/feedback-responses', { params });
    return response.data;
  },

  getFeedbackById: async (id: number, params?: StudentFeedbackParams) => {
    const response = await api.get<ApiResponse<Feedback>>(`v1/student/feedback-responses/${id}`, { params });
    return response.data;
  },

  submitFeedback: async (payload: SubmitFeedbackResponsePayload) => {
    const response = await api.post<ApiResponse<FeedbackResponse>>('v1/student/feedback-responses', payload);
    return response.data;
  },
};
