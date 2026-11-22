import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { FeedbackService } from '@/services/School/Feedbacks/feedback.service';
import type {
  FeedbackPayload,
  FeedbackExportParams,
  SubmitFeedbackResponsePayload,
} from '@/types/School/Feedbacks/feedback';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';

const onMutationError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useCreateFeedbackMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: FeedbackPayload) => FeedbackService.createFeedback(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-feedbacks'] });
      queryClient.invalidateQueries({ queryKey: ['school-fillable-feedbacks'] });
    },
    onError: onMutationError,
  });
};

export const useUpdateFeedbackMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<FeedbackPayload> }) =>
      FeedbackService.updateFeedback(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-feedbacks'] });
      queryClient.invalidateQueries({ queryKey: ['school-fillable-feedbacks'] });
    },
    onError: onMutationError,
  });
};

export const useDeleteFeedbackMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => FeedbackService.deleteFeedback(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-feedbacks'] });
      queryClient.invalidateQueries({ queryKey: ['school-fillable-feedbacks'] });
    },
    onError: onMutationError,
  });
};

export const useExportFeedbackResponsesMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: FeedbackExportParams) => FeedbackService.exportFeedbackResponses(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.feedbackResponsesExport'));
      }
    },
    onError: onMutationError,
  });
};

export const useSubmitFeedbackResponseMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitFeedbackResponsePayload) => FeedbackService.submitFeedbackResponse(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-fillable-feedbacks'] });
      queryClient.invalidateQueries({ queryKey: ['school-feedback-responses'] });
      queryClient.invalidateQueries({ queryKey: ['school-feedbacks', 'report'] });
    },
    onError: onMutationError,
  });
};

export const useUpdateFeedbackResponseMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitFeedbackResponsePayload) => FeedbackService.updateFeedbackResponse(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-fillable-feedbacks'] });
      queryClient.invalidateQueries({ queryKey: ['school-feedback-responses'] });
      queryClient.invalidateQueries({ queryKey: ['school-feedbacks', 'report'] });
    },
    onError: onMutationError,
  });
};
