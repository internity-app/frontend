import { api } from "@/lib/api";
import { FeedbackPayload, FeedbackResponsePayload } from "@/types";

export const feedbackService = {
  // School Feedbacks
  getFeedbacks: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/feedbacks", { params });
  },

  getSchoolFeedbacks: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/feedbacks", { params });
  },

  getSchoolFeedbackById: async (id: number | string) => {
    return await api.get(`/v1/school/feedbacks/${id}`);
  },

  createSchoolFeedback: async (data: FeedbackPayload) => {
    return await api.post("/v1/school/feedbacks", data);
  },

  updateSchoolFeedback: async (id: number | string, data: FeedbackPayload) => {
    return await api.put(`/v1/school/feedbacks/${id}`, data);
  },

  deleteSchoolFeedback: async (id: number | string) => {
    return await api.delete(`/v1/school/feedbacks/${id}`);
  },

  // School Feedback Responses
  getSchoolFeedbackResponses: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/feedback-responses", { params });
  },

  getSchoolFeedbackResponseById: async (id: number | string) => {
    return await api.get(`/v1/school/feedback-responses/${id}`);
  },

  createSchoolFeedbackResponse: async (data: FeedbackResponsePayload) => {
    return await api.post("/v1/school/feedback-responses", data);
  },

  // Company Feedback Responses
  getCompanyFeedbackResponses: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/company/feedback-responses", { params });
  },

  getCompanyFeedbackResponseById: async (id: number | string) => {
    return await api.get(`/v1/company/feedback-responses/${id}`);
  },

  createCompanyFeedbackResponse: async (data: FeedbackResponsePayload) => {
    return await api.post("/v1/company/feedback-responses", data);
  },

  // Feedback Reports
  getFeedbackReports: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/reports/feedbacks", { params });
  },

  exportFeedbacksReport: async (params?: Record<string, unknown>) => {
    return await api.get<Blob>("/v1/school/reports/feedbacks/export", { params, responseType: "blob" });
  },
};
