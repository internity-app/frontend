import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { InternshipPlacement } from "@/types";

export function useGradeSummaryQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.gradeSummary(params),
    () => assessmentService.getGradeSummary(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
