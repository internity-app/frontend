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
export function useDailyReportDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<DailyReport | null>({
    queryKey: queryKeys.dailyReportDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await journalService.getDailyReportDetail(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled
  });
}

export function useWeeklyApprovalDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<WeeklyApproval | null>({
    queryKey: queryKeys.weeklyApprovalDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await journalService.getWeeklyApprovalById(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}


