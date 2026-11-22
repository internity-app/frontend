import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Feedback,
  FeedbackResponse,
  SubmitFeedbackResponsePayload,
} from '@/types/School/Feedbacks/feedback';

export const CompanyFeedbackResponseService = {
  getFillableFeedbacks: async () => {
    const response = await api.get<ApiResponse<Feedback[]>>('v1/company/feedback-responses');
    return response.data;
  },

  getFillableFeedbackById: async (id: number, internshipPlacementId?: number) => {
    const response = await api.get<ApiResponse<Feedback>>(`v1/company/feedback-responses/${id}`, {
      params: internshipPlacementId ? { internship_placement_id: internshipPlacementId } : undefined,
    });
    return response.data;
  },

  submitFeedbackResponse: async (payload: SubmitFeedbackResponsePayload) => {
    const response = await api.post<ApiResponse<FeedbackResponse>>('v1/company/feedback-responses', payload);
    return response.data;
  },

  updateFeedbackResponse: async (payload: SubmitFeedbackResponsePayload) => {
    const response = await api.patch<ApiResponse<FeedbackResponse>>('v1/company/feedback-responses', payload);
    return response.data;
  },
};
