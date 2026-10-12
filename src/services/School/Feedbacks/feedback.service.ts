import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type {
  Feedback,
  FeedbackFilters,
  FeedbackPayload,
  FeedbackReport,
  FeedbackResponse,
  FeedbackResponseFilters,
  FeedbackExportParams,
  SubmitFeedbackResponsePayload,
} from '@/types/School/Feedbacks/feedback';

export const FeedbackService = {
  // FeedbackController::index -> paginator sudah dibungkus ->response()->getData(true)
  getFeedbacks: async (params?: FeedbackFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Feedback>>>('v1/school/feedbacks', { params });
    return response.data;
  },

  getFeedbackById: async (id: number) => {
    const response = await api.get<ApiResponse<Feedback>>(`v1/school/feedbacks/${id}`);
    return response.data;
  },

  createFeedback: async (payload: FeedbackPayload) => {
    const response = await api.post<ApiResponse<Feedback>>('v1/school/feedbacks', payload);
    return response.data;
  },

  updateFeedback: async (id: number, payload: Partial<FeedbackPayload>) => {
    const response = await api.put<ApiResponse<Feedback>>(`v1/school/feedbacks/${id}`, payload);
    return response.data;
  },

  deleteFeedback: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/feedbacks/${id}`);
    return response.data;
  },

  // FeedbackReportController::report (agregat per pertanyaan)
  getFeedbackReport: async (schoolFeedbackId: number) => {
    const response = await api.get<ApiResponse<FeedbackReport>>('v1/school/reports/feedbacks', {
      params: { school_feedback_id: schoolFeedbackId },
    });
    return response.data;
  },

  // FeedbackReportController::responses -> paginator sudah dibungkus ->response()->getData(true)
  getFeedbackResponses: async (params?: FeedbackResponseFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<FeedbackResponse>>>('v1/school/reports/feedbacks/responses', { params });
    return response.data;
  },

  getFeedbackResponseById: async (id: number) => {
    const response = await api.get<ApiResponse<FeedbackResponse>>(`v1/school/reports/feedbacks/responses/${id}`);
    return response.data;
  },

  // FeedbackReportController::export -> 202 + ExportBatch (dilacak lewat jobTracker store)
  exportFeedbackResponses: async (params: FeedbackExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/feedbacks/export', { params });
    return response.data;
  },

  // School\FeedbackResponseController::index -> Resource::collection(Collection): `data` berupa array biasa
  getFillableFeedbacks: async () => {
    const response = await api.get<ApiResponse<Feedback[]>>('v1/school/feedback-responses');
    return response.data;
  },

  // School\FeedbackResponseController::show (hanya survei aktif untuk SchoolSupervisor)
  getFillableFeedbackById: async (id: number, internshipPlacementId?: number) => {
    const response = await api.get<ApiResponse<Feedback>>(`v1/school/feedback-responses/${id}`, {
      params: internshipPlacementId ? { internship_placement_id: internshipPlacementId } : undefined,
    });
    return response.data;
  },

  submitFeedbackResponse: async (payload: SubmitFeedbackResponsePayload) => {
    const response = await api.post<ApiResponse<FeedbackResponse>>('v1/school/feedback-responses', payload);
    return response.data;
  },
};
