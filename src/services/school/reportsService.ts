import { api } from "@/lib/api";
import { 
  ExportResponse, 
  QueryParams, 
  AssessmentReport,
  PaginatedResponse,
  AttendanceReport,
  JournalReport,
  FeedbackResponse,
  FeedbackReport
} from "@/types";

export const reportsService = {
  exportAssessmentsReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/assessments/export", { params });
  },

  exportStudentSummary: async (id: number | string) => {
    return await api.get<ExportResponse>(`/v1/school/reports/students/${id}`);
  },

  getAssessmentReports: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AssessmentReport>>("/v1/school/reports/assessments", { params });
  },

  getAssessmentReport: async (internshipPlacementId: number | string) => {
    return await api.get<AssessmentReport>("/v1/school/reports/assessments", {
      params: { internship_placement_id: internshipPlacementId },
    });
  },

  getAttendanceReport: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<AttendanceReport>>("/v1/school/reports/attendances", { params });
  },

  exportAttendanceReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/attendance/export", { params });
  },

  getJournalReport: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<JournalReport>>("/v1/school/reports/daily-reports", { params });
  },

  exportJournalReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/daily-reports/export", { params });
  },

  getFeedbackReports: async (schoolFeedbackId: number | string) => {
    return await api.get<FeedbackReport>("/v1/school/reports/feedbacks", {
      params: { school_feedback_id: schoolFeedbackId },
    });
  },

  exportFeedbacksReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/feedbacks/export", { params });
  },

  getAdminSchoolFeedbackResponses: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<FeedbackResponse>>("/v1/school/reports/feedbacks/responses", { params });
  },

  exportDocumentations: async (params: { internship_placement_id?: number | string; class_id?: number | string }) => {
    return await api.get<ExportResponse>("/v1/school/reports/documentations/export", { params });
  },

  exportPlacementsReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/placements/export", { params });
  },
};
