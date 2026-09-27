import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { FeedbackResponsePayload, FeedbackResponse, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { feedbacksService } from "@/services/company/feedbacksService";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbacksService.createCompanyFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyFeedbackResponses() });
      toast.success("Tanggapan berhasil disimpan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
