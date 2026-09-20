import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { reportsService } from "@/services/company/reportsService";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceReport, DailyReport, QueryParams } from "@/types";

export function useCompanyAttendanceReportQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<AttendanceReport>(
    queryKeys.companyAttendanceReports(params),
    () => reportsService.getCompanyAttendanceReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyDailyReportQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.companyDailyReports(params),
    () => reportsService.getCompanyDailyReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}
