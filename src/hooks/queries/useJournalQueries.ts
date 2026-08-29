import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { journalService } from "@/services/journalService";
import { QueryParams, DailyReport, WeeklyApproval } from "@/types";
import { queryKeys } from "@/constants/queryKeys";

export function useDailyReportsQuery(params?: QueryParams) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.dailyReports(params),
    () => journalService.getDailyReports(params),
  );
}

export function useWeeklyApprovalsQuery(params?: QueryParams) {
  return usePaginatedQuery<WeeklyApproval>(queryKeys.weeklyApprovals(params), () =>
    journalService.getWeeklyApprovals(params),
  );
}
import { useQuery } from "@tanstack/react-query";
export function useDailyReportDetailQuery(id: number | string) {
  return useQuery<DailyReport | null>({
    queryKey: ["dailyReports", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await journalService.getDailyReportDetail(id);
      return (res.data as unknown as DailyReport) || null;
    },
    enabled: !!id
  });
}

