import { useQuery } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { AssessmentTemplate } from "@/types";

export function useSchoolTemplatesQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<AssessmentTemplate>(
    queryKeys.schoolTemplates(params),
    () => assessmentService.getSchoolTemplates(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useSchoolTemplateDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<AssessmentTemplate | null>({
    queryKey: queryKeys.schoolTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getSchoolTemplateById(id);
      return res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
