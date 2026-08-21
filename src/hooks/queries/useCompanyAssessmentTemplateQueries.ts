import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { CompanyAssessmentTemplate, QueryParams } from "@/types";

export function useCompanyTemplatesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<CompanyAssessmentTemplate>(
    queryKeys.companyTemplates(params as QueryParams),
    () => assessmentService.getCompanyTemplates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyTemplateDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<CompanyAssessmentTemplate | null>({
    queryKey: queryKeys.companyTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getCompanyTemplateById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}
