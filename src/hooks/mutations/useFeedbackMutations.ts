import { useMutation, useQueryClient } from "@tanstack/react-query";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { FeedbackPayload, FeedbackResponsePayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, FeedbackPayload>({
    mutationFn: async (payload: FeedbackPayload) => {
      return await feedbackService.createSchoolFeedback(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbacks() });
    },
  });
}

export function useUpdateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; payload: FeedbackPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: FeedbackPayload }) => {
      return await feedbackService.updateSchoolFeedback(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbacks() });
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbackDetail(variables.id) });
    },
  });
}

export function useDeleteFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await feedbackService.deleteSchoolFeedback(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbacks() });
    },
  });
}

export function useCreateCompanyFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbackService.createCompanyFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyFeedbackResponses() });
    },
  });
}

export function useCreateSchoolFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbackService.createSchoolFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolFeedbackResponses() });
    },
  });
}
