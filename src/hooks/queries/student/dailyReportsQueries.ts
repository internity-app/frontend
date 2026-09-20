import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { dailyReportsService } from "@/services/student/dailyReportsService";
import { QueryParams, DailyReport } from "@/types";
import { queryKeys } from "@/constants/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";

export function useDailyReportsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.dailyReports(params),
    () => dailyReportsService.getDailyReports(params),
    { enabled },
  );
}

export function useDailyReportDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<DailyReport | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.dailyReportDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await dailyReportsService.getDailyReportDetail(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled
  });
}

