import { api } from "@/lib/api";
import { QueryParams, PaginatedMeta, PaginatedResponse, CompanyQuestionnaire, CompanyQuestionnaireResponse, SubmitQuestionnairePayload, Feedback, FeedbackResponsePayload, FeedbackResponse } from "@/types";

export const questionnairesFeedbacksService = {
  getStudentQuestionnaires: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/student/questionnaire-responses", { params });
  },

  getStudentQuestionnaireDetail: async (id: number | string, params?: QueryParams) => {
    return await api.get<CompanyQuestionnaire>(`/v1/student/questionnaire-responses/${id}`, { params });
  },

  submitStudentQuestionnaire: async (data: SubmitQuestionnairePayload) => {
    return await api.post<CompanyQuestionnaireResponse>("/v1/student/questionnaire-responses", data);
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
};
