import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { attendanceService, journalService } from "@/services";

export function useAttendanceReportQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.attendanceReport(params),
    queryFn: async () => {
      const res = await attendanceService.getAttendanceReport(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useJournalReportQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.journalReport(params),
    queryFn: async () => {
      const res = await journalService.getJournalReport(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
