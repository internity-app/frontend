import { assessmentsService } from "@/services/company/assessmentsService";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";

import { CompanyAssessment, QueryParams } from "@/types";

export function useCompanyAssessmentsQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyAssessment>(
    queryKeys.companyAssessments(params),
    () => assessmentsService.getCompanyAssessments(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyAssessmentDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<CompanyAssessment | null>({
    queryKey: queryKeys.companyAssessmentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentsService.getCompanyAssessmentById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
    staleTime: 5 * 60 * 1000,
  });
}


