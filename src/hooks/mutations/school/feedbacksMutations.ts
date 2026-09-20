import { feedbacksService } from "@/services/school/feedbacksService";
import { feedbacksService as schoolFeedbacksService } from "@/services/school/feedbacksService";
import { feedbacksService as companyFeedbacksService } from "@/services/company/feedbacksService";
import { questionnairesFeedbacksService as studentFeedbacksService } from "@/services/student/questionnairesFeedbacksService";
import { reportsService as schoolReportsService } from "@/services/school/reportsService";
import { handleSyncExport } from "@/lib/export";

import { AxiosResponse } from 'axios';
import { ApiErrorResponse, Feedback, FeedbackPayload, FeedbackResponse, FeedbackResponsePayload, QueryParams } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";

export function useCreateSchoolFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await feedbacksService.createSchoolFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolFeedbackResponses() });
    },
  });
}

export function useCreateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Feedback>, AxiosError<ApiErrorResponse>, FeedbackPayload>({
    mutationFn: async (payload: FeedbackPayload) => {
      return await schoolFeedbacksService.createSchoolFeedback(payload);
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
      return await schoolFeedbacksService.updateSchoolFeedback(id, payload);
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
      return await schoolFeedbacksService.deleteSchoolFeedback(id);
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
      return await companyFeedbacksService.createCompanyFeedbackResponse(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyFeedbackResponses() });
    },
  });
}

export function useSubmitStudentFeedbackResponseMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FeedbackResponse>, AxiosError<ApiErrorResponse>, FeedbackResponsePayload>({
    mutationFn: async (payload: FeedbackResponsePayload) => {
      return await studentFeedbacksService.submitStudentFeedbackResponse(payload);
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
        triggerExport: () => schoolReportsService.exportFeedbacksReport(fullParams),
        defaultFilename: format === "pdf" ? "rekap-feedback.pdf" : "rekap-feedback.xlsx",
        successMessage: `Berkas rekap feedback (${format.toUpperCase()}) berhasil diunduh.`,
      });
    },
  });
}

