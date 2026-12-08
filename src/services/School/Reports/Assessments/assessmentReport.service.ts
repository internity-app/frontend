import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type {
  AssessmentReportItem,
  AssessmentReportFilters,
  AssessmentExportParams,
  AssessmentReportFilterOptions,
  AssessmentReportFilterOptionsParams,
} from '@/types/School/Reports/Assessments/assessmentReport';

export const AssessmentReportService = {
  getAssessmentReport: async (params?: AssessmentReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AssessmentReportItem>>>('v1/school/reports/assessments', { params });
    return response.data;
  },

  getAssessmentReportDetail: async (placementId: number) => {
    const response = await api.get<ApiResponse<AssessmentReportItem>>('v1/school/reports/assessments', {
      params: { internship_placement_id: placementId },
    });
    return response.data;
  },

  exportAssessmentReport: async (params: AssessmentExportParams) => {
    const response = await api.post<ApiResponse<ExportBatch>>('v1/school/reports/assessments/export', params);
    return response.data;
  },

  exportStudentSummary: async (studentId: number) => {
    const response = await api.post<ApiResponse<ExportBatch>>(`v1/school/reports/students/${studentId}/export`);
    return response.data;
  },

  getFilterOptions: async (params?: AssessmentReportFilterOptionsParams) => {
    const response = await api.get<ApiResponse<AssessmentReportFilterOptions>>('v1/school/reports/assessments/filter-options', { params });
    return response.data;
  },
};
