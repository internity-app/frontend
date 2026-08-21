import { useQuery } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { SchoolAssessmentTemplate, QueryParams } from "@/types";

export function useSchoolTemplatesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<SchoolAssessmentTemplate>(
    queryKeys.schoolTemplates(params as QueryParams),
    () => assessmentService.getSchoolTemplates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useSchoolTemplateDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<SchoolAssessmentTemplate | null>({
    queryKey: queryKeys.schoolTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getSchoolTemplateById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}
