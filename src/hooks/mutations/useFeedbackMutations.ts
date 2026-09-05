import { useMutation, useQueryClient } from "@tanstack/react-query";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { FeedbackPayload, FeedbackResponsePayload, Feedback, FeedbackResponse, ApiErrorResponse, QueryParams } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { handleSyncExport } from "@/lib/export";

export function useCreateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Feedback>, AxiosError<ApiErrorResponse>, FeedbackPayload>({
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

  return useMutation<AxiosResponse<Feedback>, AxiosError<ApiErrorResponse>, { id: number | string; payload: FeedbackPayload }>({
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

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, number | string>({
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

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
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

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbackService.createSchoolFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolFeedbackResponses() });
    },
  });
}

export function useSubmitStudentFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbackService.submitStudentFeedbackResponse(payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.studentFeedbacks() });
      if (variables.school_feedback_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.studentFeedbackDetail(variables.school_feedback_id),
        });
      }
    },
  });
}

export function useExportFeedbacksReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { params?: QueryParams; format: "excel" | "pdf" }>({
    mutationFn: async ({ params, format }) => {
      const fullParams = { ...params, format };
      await handleSyncExport({
        triggerExport: () => feedbackService.exportFeedbacksReport(fullParams),
        defaultFilename: format === "pdf" ? "rekap-feedback.pdf" : "rekap-feedback.xlsx",
        successMessage: `Berkas rekap feedback (${format.toUpperCase()}) berhasil diunduh.`,
      });
    },
  });
}
