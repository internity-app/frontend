import { api } from "@/lib/api";
import { FeedbackPayload, FeedbackResponsePayload, Feedback, FeedbackResponse, QueryParams, PaginatedResponse } from "@/types";

export const feedbackService = {
  getFeedbacks: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/school/feedbacks", { params });
  },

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

  getCompanyFeedbackResponses: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/company/feedback-responses", { params });
  },

  getCompanyFeedbackResponseById: async (id: number | string, params?: QueryParams) => {
    return await api.get<Feedback>(`/v1/company/feedback-responses/${id}`, { params });
  },

  createCompanyFeedbackResponse: async (data: FeedbackResponsePayload) => {
    return await api.post<FeedbackResponse>("/v1/company/feedback-responses", data);
  },

  getFeedbackReports: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/school/reports/feedbacks", { params });
  },

  exportFeedbacksReport: async (params?: QueryParams) => {
    return await api.get<Blob>("/v1/school/reports/feedbacks/export", { params, responseType: "blob" });
  },

  getStudentFeedbacks: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Feedback>>("/v1/student/feedback-responses", { params });
  },

  getStudentFeedbackDetail: async (id: number | string, params?: QueryParams) => {
    return await api.get<Feedback>(`/v1/student/feedback-responses/${id}`, { params });
  },

  submitStudentFeedbackResponse: async (data: FeedbackResponsePayload) => {
    return await api.post<FeedbackResponse>("/v1/student/feedback-responses", data);
  },

  getAdminSchoolFeedbackResponses: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<FeedbackResponse>>("/v1/school/reports/feedbacks/responses", { params });
  },
};
