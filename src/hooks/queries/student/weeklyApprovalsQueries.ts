import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { QueryParams, WeeklyApproval } from "@/types";
import { queryKeys } from "@/constants/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";
import { weeklyApprovalsService } from "@/services/student/weeklyApprovalsService";

export function useWeeklyApprovalsQuery(params?: QueryParams) {
  return usePaginatedQuery<WeeklyApproval>(queryKeys.weeklyApprovals(params), () =>
    weeklyApprovalsService.getWeeklyApprovals(params),
  );
}

export function useWeeklyApprovalDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<WeeklyApproval | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.weeklyApprovalDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await weeklyApprovalsService.getWeeklyApprovalById(id);
      return (res.data as unknown as WeeklyApproval) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}
