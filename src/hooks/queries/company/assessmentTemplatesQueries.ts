import { assessmentTemplatesService } from "@/services/company/assessmentTemplatesService";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";

import { queryKeys } from "@/constants/queryKeys";
import { CompanyAssessmentTemplate, QueryParams } from "@/types";

export function useCompanyAssessmentTemplatesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<CompanyAssessmentTemplate>(
    queryKeys.companyTemplates(params),
    () => assessmentTemplatesService.getCompanyAssessmentTemplates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyAssessmentTemplateDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<CompanyAssessmentTemplate | null>({
    queryKey: queryKeys.companyTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentTemplatesService.getCompanyAssessmentTemplateById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}


