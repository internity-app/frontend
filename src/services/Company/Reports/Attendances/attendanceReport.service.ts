import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { AttendanceReport, CompanyAttendanceReportFilters } from '@/types/Company/Reports/Attendances/attendanceReport';

export const CompanyAttendanceReportService = {
  // CompanyReportController::attendanceReport -> paginator sudah dibungkus ->response()->getData(true)
  getAttendanceReports: async (params?: CompanyAttendanceReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AttendanceReport>>>('v1/company/reports/attendances', { params });
    return response.data;
  },
};
