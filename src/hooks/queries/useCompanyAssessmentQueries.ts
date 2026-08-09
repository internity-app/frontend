import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { CompanyAssessment, AssessmentTemplate } from "@/types";
export function useCompanyAssessmentsQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<CompanyAssessment>(
    queryKeys.companyAssessments(params),
    () => assessmentService.getCompanyAssessments(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyAssessmentDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<CompanyAssessment | null>({
    queryKey: queryKeys.companyAssessmentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getCompanyAssessmentById(id);
      return res.data;
    },
    enabled: enabled && Boolean(id),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCompanyTemplatesQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<AssessmentTemplate>(
    queryKeys.companyTemplates(params),
    () => assessmentService.getCompanyTemplates(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
