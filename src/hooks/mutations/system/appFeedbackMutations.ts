import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { appFeedbackService } from "@/services/system/appFeedbackService";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, AppFeedback } from "@/types";
import { CreateAppFeedbackInput, UpdateAppFeedbackStatusInput } from "@/schemas/system/appFeedbackSchema";

export function useSubmitAppFeedbackMutation(onSuccessCallback?: (data: AppFeedback) => void) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<AppFeedback>,
    AxiosError<ApiErrorResponse>,
    CreateAppFeedbackInput | FormData
  >({
    mutationFn: async (payload: CreateAppFeedbackInput | FormData) => {
      return await appFeedbackService.submitFeedback(payload);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appFeedbacks() });
      if (res.data && onSuccessCallback) {
        onSuccessCallback(res.data);
      }
    },
  });
}

export function useUpdateAppFeedbackStatusMutation(
  id: number | string,
  onSuccessCallback?: (data: AppFeedback) => void
) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<AppFeedback>,
    AxiosError<ApiErrorResponse>,
    UpdateAppFeedbackStatusInput
  >({
    mutationFn: async (payload: UpdateAppFeedbackStatusInput) => {
      return await appFeedbackService.updateStatus(id, payload);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appFeedbacks() });
      queryClient.invalidateQueries({ queryKey: queryKeys.appFeedbackDetail(id) });
      if (res.data && onSuccessCallback) {
        onSuccessCallback(res.data);
      }
    },
  });
}
