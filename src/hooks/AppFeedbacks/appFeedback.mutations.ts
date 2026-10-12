import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { UserAppFeedbackService } from '@/services/AppFeedbacks/appFeedback.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useCreateAppFeedbackMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: UserAppFeedbackService.createAppFeedback,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['userAppFeedbacks'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
