import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { attendanceService, journalService } from "@/services";

export function useAttendanceReportQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Record<string, unknown>>(
    queryKeys.attendanceReport(params),
    () => attendanceService.getAttendanceReport(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useJournalReportQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Record<string, unknown>>(
    queryKeys.journalReport(params),
    () => journalService.getJournalReport(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
