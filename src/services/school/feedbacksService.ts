import { api } from "@/lib/api";
import { Feedback, FeedbackPayload, FeedbackResponse, FeedbackResponsePayload, PaginatedResponse, QueryParams } from "@/types";

export const feedbacksService = {
  getSchoolFeedbacks: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/school/feedbacks", { params });
  },

  getSchoolFeedbackById: async (id: number | string, params?: QueryParams) => {
    return await api.get<Feedback>(`/v1/school/feedbacks/${id}`, { params, headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createSchoolFeedback: async (data: FeedbackPayload) => {
    return await api.post<Feedback>("/v1/school/feedbacks", data);
  },

  updateSchoolFeedback: async (id: number | string, data: FeedbackPayload) => {
    return await api.put<Feedback>(`/v1/school/feedbacks/${id}`, data);
  },

  deleteSchoolFeedback: async (id: number | string) => {
    return await api.delete<{ message?: string; data?: void }>(`/v1/school/feedbacks/${id}`);
  },

  getSchoolFeedbackResponses: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/school/feedback-responses", { params });
  },

  getSchoolFeedbackResponseById: async (id: number | string, params?: QueryParams) => {
    return await api.get<Feedback>(`/v1/school/feedback-responses/${id}`, { params });
  },

  getAdminSchoolFeedbackResponseById: async (id: number | string) => {
    return await api.get<FeedbackResponse>(`/v1/school/reports/feedbacks/responses/${id}`);
  },

  createSchoolFeedbackResponse: async (data: FeedbackResponsePayload) => {
    return await api.post<FeedbackResponse>("/v1/school/feedback-responses", data);
  },

  getAdminSchoolFeedbackResponses: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<FeedbackResponse>>("/v1/school/reports/feedbacks/responses", { params });
  },

};
