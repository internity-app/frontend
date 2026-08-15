import { useMutation, useQueryClient } from "@tanstack/react-query";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { FeedbackPayload, FeedbackResponsePayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, FeedbackPayload>({
    mutationFn: async (payload: FeedbackPayload) => {
      const res = await feedbackService.createSchoolFeedback(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner feedback sekolah berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbacks() });
    },
  });
}

export function useUpdateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: FeedbackPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: FeedbackPayload }) => {
      const res = await feedbackService.updateSchoolFeedback(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Kuesioner feedback sekolah berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbacks() });
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbackDetail(variables.id) });
    },
  });
}

export function useDeleteFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await feedbackService.deleteSchoolFeedback(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner feedback sekolah berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbacks() });
    },
  });
}

export function useCreateCompanyFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      const res = await feedbackService.createCompanyFeedbackResponse(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Feedback industri berhasil dikirim.");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyFeedbackResponses() });
    },
  });
}

export function useCreateSchoolFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      const res = await feedbackService.createSchoolFeedbackResponse(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Feedback berhasil dikirim.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolFeedbackResponses() });
    },
  });
}
