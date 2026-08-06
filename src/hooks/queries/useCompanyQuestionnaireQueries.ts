import { useQuery } from "@tanstack/react-query";
import { questionnaireService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useCompanyQuestionnairesQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyQuestionnaires(params),
    queryFn: async () => {
      const res = await questionnaireService.getQuestionnaires(params);
      return res.data;
    },
    enabled,
  });
}

export function useCompanyQuestionnaireDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyQuestionnaireDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await questionnaireService.getQuestionnaireById(id);
      return res.data?.data || res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
