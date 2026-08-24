import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolAssessment, QueryParams } from "@/types";
export function useDefenseAssessmentsQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<SchoolAssessment>(
    queryKeys.defenseAssessments(params as QueryParams),
    () => assessmentService.getSchoolAssessments(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useDefenseAssessmentDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<SchoolAssessment | null>({
    queryKey: queryKeys.defenseAssessmentDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getSchoolAssessmentById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}
