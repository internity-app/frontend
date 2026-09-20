import { api } from "@/lib/api";
import { FeedbackResponsePayload, Feedback, FeedbackResponse, QueryParams, PaginatedResponse } from "@/types";

export const feedbacksService = {
  getCompanyFeedbackResponses: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/company/feedback-responses", { params });
  },
  getCompanyFeedbackResponseById: async (id: number | string, params?: QueryParams) => {
    return await api.get<Feedback>(`/v1/company/feedback-responses/${id}`, { params });
  },
  createCompanyFeedbackResponse: async (data: FeedbackResponsePayload) => {
    return await api.post<FeedbackResponse>("/v1/company/feedback-responses", data);
  },
};
