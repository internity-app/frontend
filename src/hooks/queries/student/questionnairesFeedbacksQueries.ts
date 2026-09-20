import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { questionnairesFeedbacksService } from "@/services/student/questionnairesFeedbacksService";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, CompanyQuestionnaire, Feedback } from "@/types";

export function useStudentQuestionnairesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyQuestionnaire>(
    queryKeys.studentQuestionnaires(params),
    () => questionnairesFeedbacksService.getStudentQuestionnaires(params),
    { enabled },
  );
}

export function useStudentQuestionnaireDetailQuery(
  id: number | string,
  params?: QueryParams,
  enabled = true,
) {
  return useQuery({
    queryKey: [...queryKeys.studentQuestionnaireDetail(id), params],
    queryFn: async () => {
      const res = await questionnairesFeedbacksService.getStudentQuestionnaireDetail(id, params);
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
    () => questionnairesFeedbacksService.getStudentFeedbacks(params),
    { enabled },
  );
}

export function useStudentFeedbackDetailQuery(
  id: number | string,
  params?: QueryParams,
  enabled = true,
) {
  return useQuery({
    queryKey: [...queryKeys.studentFeedbackDetail(id), params],
    queryFn: async () => {
      const res = await questionnairesFeedbacksService.getStudentFeedbackDetail(id, params);
      return res.data || null;
    },
    enabled: !!id && enabled,
  });
}


