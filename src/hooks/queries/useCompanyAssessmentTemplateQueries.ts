import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AssessmentTemplate } from "@/types";
export function useCompanyTemplatesQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<AssessmentTemplate>(
    queryKeys.companyTemplates(params),
    () => assessmentService.getCompanyTemplates(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyTemplateDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<AssessmentTemplate | null>({
    queryKey: queryKeys.companyTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getCompanyTemplateById(id);
      return res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
