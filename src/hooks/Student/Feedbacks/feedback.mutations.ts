import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentFeedbackService } from '@/services/Student/Feedbacks/feedback.service';
import type { SubmitFeedbackResponsePayload } from '@/types/Student/Feedbacks/feedback';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSubmitStudentFeedbackMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitFeedbackResponsePayload) => StudentFeedbackService.submitFeedback(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-feedbacks'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateStudentFeedbackMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitFeedbackResponsePayload) => StudentFeedbackService.updateFeedback(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-feedbacks'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
