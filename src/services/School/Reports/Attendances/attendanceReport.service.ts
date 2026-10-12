import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type {
  AttendanceReport,
  AttendanceReportFilters,
  AttendanceReportExportParams,
  AttendanceReportFilterOptions,
  AttendanceReportFilterOptionsParams,
} from '@/types/School/Reports/Attendances/attendanceReport';

export const AttendanceReportService = {
  // AttendanceReportController::index -> paginator sudah dibungkus ->response()->getData(true)
  getAttendanceReports: async (params?: AttendanceReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AttendanceReport>>>('v1/school/reports/attendances', { params });
    return response.data;
  },

  // AttendanceReportController::filterOptions (butuh permission attendances:read)
  getFilterOptions: async (params?: AttendanceReportFilterOptionsParams) => {
    const response = await api.get<ApiResponse<AttendanceReportFilterOptions>>('v1/school/reports/attendances/filter-options', { params });
    return response.data;
  },

  // AttendanceReportController::export -> 202 + ExportBatch (dilacak lewat jobTracker store)
  exportAttendanceReports: async (params: AttendanceReportExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/attendances/export', { params });
    return response.data;
  },
};
