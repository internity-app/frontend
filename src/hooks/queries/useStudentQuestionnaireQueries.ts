import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { questionnaireService } from "@/services/questionnaireService";
import { feedbackService } from "@/services/feedbackService";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, CompanyQuestionnaire, Feedback } from "@/types";

export function useStudentQuestionnairesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyQuestionnaire>(
    queryKeys.studentQuestionnaires(params),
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
      return res.data || null;
    },
    enabled: !!id && enabled,
  });
}

export function useStudentFeedbacksQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<Feedback>(
    queryKeys.studentFeedbacks(params),
    () => feedbackService.getStudentFeedbacks(params),
    { enabled },
  );
}

export function useStudentFeedbackDetailQuery(
  id: number | string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.studentFeedbackDetail(id),
    queryFn: async () => {
      const res = await feedbackService.getStudentFeedbackDetail(id);
      return res.data || null;
    },
    enabled: !!id && enabled,
  });
}
