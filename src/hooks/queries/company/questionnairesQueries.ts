import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { questionnairesService } from "@/services/company/questionnairesService";
import { queryKeys } from "@/constants/queryKeys";
import { CompanyQuestionnaire, QueryParams } from "@/types";
export function useCompanyQuestionnairesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyQuestionnaire>(
    queryKeys.companyQuestionnaires(params),
    () => questionnairesService.getCompanyQuestionnaires(params),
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
      const res = await questionnairesService.getCompanyQuestionnaireById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}


