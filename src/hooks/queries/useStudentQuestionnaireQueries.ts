import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { questionnaireService } from "@/services/questionnaireService";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams } from "@/types";

export function useStudentQuestionnairesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<import("@/types").CompanyQuestionnaire>(
    queryKeys.studentQuestionnaires(params as QueryParams),
    () => questionnaireService.getStudentQuestionnaires(params),
    { enabled },
  );
}

export function useStudentQuestionnaireDetailQuery(
  id: number | string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.studentQuestionnaireDetail(id),
    queryFn: async () => {
      const res = await questionnaireService.getStudentQuestionnaireDetail(id);
      return res.data.data || null;
    },
    enabled: !!id && enabled,
  });
}

