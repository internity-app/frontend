import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { appFeedbackService } from "@/services/appFeedbackService";
import { queryKeys } from "@/constants/queryKeys";
import {
  ApiErrorResponse,
  AppFeedback,
  CreateAppFeedbackPayload,
  UpdateAppFeedbackStatusPayload,
} from "@/types";

export function useSubmitAppFeedbackMutation(onSuccessCallback?: (data: AppFeedback) => void) {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<AppFeedback>,
    AxiosError<ApiErrorResponse>,
    CreateAppFeedbackPayload | FormData
  >({
    mutationFn: async (payload: CreateAppFeedbackPayload | FormData) => {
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
    UpdateAppFeedbackStatusPayload
  >({
    mutationFn: async (payload: UpdateAppFeedbackStatusPayload) => {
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
