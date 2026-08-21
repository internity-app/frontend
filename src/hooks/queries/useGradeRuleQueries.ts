import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services/assessmentService";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { QueryParams, GradeRule } from "@/types";

export function useGradeRulesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<GradeRule>(
    queryKeys.gradeRules(params),
    () => assessmentService.getGradeRules(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useGradeRuleDetailQuery(id: number | string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.gradeRuleDetail(id),
    queryFn: async () => {
      const res = await assessmentService.getGradeRuleById(id);
      return res.data || null;
    },
    enabled: !!id && enabled,
  });
}
