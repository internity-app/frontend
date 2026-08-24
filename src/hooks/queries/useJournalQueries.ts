import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { journalService } from "@/services/journalService";
import { QueryParams, DailyReport, WeeklyApproval } from "@/types";
import { queryKeys } from "@/constants/queryKeys";

export function useDailyReportsQuery(params?: QueryParams) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.dailyReports(params as QueryParams),
    () => journalService.getDailyReports(params),
  );
}

export function useWeeklyApprovalsQuery(params?: QueryParams) {
  return usePaginatedQuery<WeeklyApproval>(queryKeys.weeklyApprovals(), () =>
    journalService.getWeeklyApprovals(params),
  );
}
import { useQuery } from "@tanstack/react-query";
export function useDailyReportDetailQuery(id: number | string) {
  return useQuery({
    queryKey: ["dailyReports", "detail", id],
    queryFn: () => journalService.getDailyReportDetail(id),
    enabled: !!id
  });
}

