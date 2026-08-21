import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { questionnaireService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { CompanyQuestionnaire, QueryParams } from "@/types";
export function useCompanyQuestionnairesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyQuestionnaire>(
    queryKeys.companyQuestionnaires(params),
    () => questionnaireService.getQuestionnaires(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyQuestionnaireDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<CompanyQuestionnaire | null>({
    queryKey: queryKeys.companyQuestionnaireDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await questionnaireService.getQuestionnaireById(id);
      return res.data?.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}
