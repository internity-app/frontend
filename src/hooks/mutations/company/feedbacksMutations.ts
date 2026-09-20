import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { FeedbackResponsePayload, FeedbackResponse, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { feedbacksService } from "@/services/company/feedbacksService";

export function useCreateCompanyFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbacksService.createCompanyFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyFeedbackResponses() });
    },
  });
}
