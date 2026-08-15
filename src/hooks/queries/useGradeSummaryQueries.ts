import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { InternshipPlacement, AssessmentReport, QueryParams } from "@/types";

export function useGradeSummaryQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.gradeSummary(params as Record<string, unknown>),
    () => assessmentService.getGradeSummary(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useAssessmentReportQuery(placementId: number | string, enabled = true) {
  return useQuery<AssessmentReport>({
    queryKey: queryKeys.assessmentReport(placementId),
    queryFn: async () => {
      const res = await assessmentService.getAssessmentReport(placementId);
      return res.data;
    },
    enabled: enabled && !!placementId,
  });
}
