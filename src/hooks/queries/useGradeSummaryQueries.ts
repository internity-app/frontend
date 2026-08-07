import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";

export function useGradeSummaryQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.gradeSummary(params),
    queryFn: async () => {
      const res = await assessmentService.getGradeSummary(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
