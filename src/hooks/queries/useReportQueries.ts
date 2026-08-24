import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { attendanceService, journalService } from "@/services";
import { AttendanceReport, JournalReport, QueryParams } from "@/types";

export function useAttendanceReportQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AttendanceReport>(
    queryKeys.attendanceReport(params),
    () => attendanceService.getAttendanceReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useJournalReportQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<JournalReport>(
    queryKeys.journalReport(params),
    () => journalService.getJournalReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}
