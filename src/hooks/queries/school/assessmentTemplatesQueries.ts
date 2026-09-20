import { assessmentTemplatesService } from "@/services/school/assessmentTemplatesService";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, SchoolAssessmentTemplate, GradeRule } from "@/types";
import { useCallback } from "react";
import { AsyncSelectOption } from "@/components/ui/AsyncSelect";

export function useGradeRulesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<GradeRule>(
    queryKeys.gradeRules(params),
    () => assessmentTemplatesService.getGradeRules(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useGradeRuleDetailQuery(id: number | string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.gradeRuleDetail(id),
    queryFn: async () => {
      const res = await assessmentTemplatesService.getGradeRuleById(id);
      return res.data || null;
    },
    enabled: !!id && enabled,
  });
}

export function useSchoolTemplatesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<SchoolAssessmentTemplate>(
    queryKeys.schoolTemplates(params),
    () => assessmentTemplatesService.getSchoolTemplates(params),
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
      const res = await assessmentTemplatesService.getSchoolTemplateById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useSchoolTemplateOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<SchoolAssessmentTemplate>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.schoolTemplates(params),
        queryFn: () => assessmentTemplatesService.getSchoolTemplates(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((t: SchoolAssessmentTemplate) => ({
        value: String(t.id),
        label: t.name || (t as unknown as { title?: string }).title || "Template",
        sublabel: t.major?.name ? `Jurusan: ${t.major.name}` : undefined,
        raw: t,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Company Assessment Template dropdown options.
 */



