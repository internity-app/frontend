import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type {
  AssessmentReportItem,
  AssessmentReportFilters,
  AssessmentExportParams,
} from '@/types/School/Reports/Assessments/assessmentReport';

export const AssessmentReportService = {
  // AssessmentReportController::report -> paginator sudah dibungkus ->response()->getData(true)
  getAssessmentReport: async (params?: AssessmentReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AssessmentReportItem>>>('v1/school/reports/assessments', { params });
    return response.data;
  },

  // internship_placement_id -> satu rekap (tanpa paginasi) lengkap dengan rincian skor per komponen
  getAssessmentReportDetail: async (placementId: number) => {
    const response = await api.get<ApiResponse<AssessmentReportItem>>('v1/school/reports/assessments', {
      params: { internship_placement_id: placementId },
    });
    return response.data;
  },

  // AssessmentReportController::export -> 202 + ExportBatch
  exportAssessmentReport: async (params: AssessmentExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/assessments/export', { params });
    return response.data;
  },

  // AssessmentReportController::studentSummary -> 202 + ExportBatch (id = student id)
  exportStudentSummary: async (studentId: number) => {
    const response = await api.get<ApiResponse<ExportBatch>>(`v1/school/reports/students/${studentId}`);
    return response.data;
  },
};
