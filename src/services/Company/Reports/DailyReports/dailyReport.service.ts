import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { DailyReport, CompanyDailyReportFilters } from '@/types/Company/Reports/DailyReports/dailyReport';

export const CompanyDailyReportService = {
  // CompanyReportController::dailyReport -> paginator sudah dibungkus ->response()->getData(true)
  getDailyReports: async (params?: CompanyDailyReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<DailyReport>>>('v1/company/reports/daily-reports', { params });
    return response.data;
  },
};
