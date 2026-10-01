import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { SubmitQuestionnairePayload, ApiErrorResponse, CompanyQuestionnaireResponse, FeedbackResponse, FeedbackResponsePayload } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { questionnairesFeedbacksService } from "@/services/student/questionnairesFeedbacksService";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useSubmitStudentQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyQuestionnaireResponse>, AxiosError<ApiErrorResponse>, SubmitQuestionnairePayload>({
    mutationFn: async (payload: SubmitQuestionnairePayload) => {
      return await questionnairesFeedbacksService.submitStudentQuestionnaire(payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.studentQuestionnaires() });
      if (variables.company_questionnaire_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.studentQuestionnaireDetail(variables.company_questionnaire_id),
        });
      }
      toast.success("Kuesioner berhasil dikirim");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useSubmitStudentFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await questionnairesFeedbacksService.submitStudentFeedbackResponse(payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.studentFeedbacks() });
      if (variables.school_feedback_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.studentFeedbackDetail(variables.school_feedback_id),
        });
      }
      toast.success("Tanggapan umpan balik berhasil dikirim");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
