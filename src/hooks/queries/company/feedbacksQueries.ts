import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { Feedback, QueryParams } from "@/types";
import { feedbacksService } from "@/services/company/feedbacksService";

export function useCompanyFeedbackDetailQuery(
  id: number | string | null,
  params?: QueryParams,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.companyFeedbackDetail(id ?? "", params),
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbacksService.getCompanyFeedbackResponseById(id, params);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useCompanyFeedbackResponsesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<Feedback>(
    queryKeys.companyFeedbackResponses(params),
    () => feedbacksService.getCompanyFeedbackResponses(params),
    { enabled },
  );
}


