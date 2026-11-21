import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyFeedbackResponseService } from '@/services/Company/FeedbackResponses/feedbackResponse.service';
import type { SubmitFeedbackResponsePayload } from '@/types/School/Feedbacks/feedback';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onMutationError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useSubmitCompanyFeedbackResponseMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitFeedbackResponsePayload) => CompanyFeedbackResponseService.submitFeedbackResponse(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-fillable-feedbacks'] });
    },
    onError: onMutationError,
  });
};

export const useUpdateCompanyFeedbackResponseMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitFeedbackResponsePayload) => CompanyFeedbackResponseService.updateFeedbackResponse(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-fillable-feedbacks'] });
    },
    onError: onMutationError,
  });
};
