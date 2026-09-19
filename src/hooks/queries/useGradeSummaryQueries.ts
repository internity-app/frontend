import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService, placementService } from "@/services";
import { InternshipPlacement, AssessmentReport, QueryParams } from "@/types";

export function useGradeSummaryQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.gradeSummary(params),
    () => placementService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useAssessmentReportQuery(
  placementId: number | string,
  enabled = true,
) {
  return useQuery<AssessmentReport>({
    queryKey: queryKeys.assessmentReport(placementId),
    queryFn: async () => {
      const res = await assessmentService.getAssessmentReport(placementId);
      return res.data || null;
    },
    enabled: enabled && !!placementId,
  });
}
