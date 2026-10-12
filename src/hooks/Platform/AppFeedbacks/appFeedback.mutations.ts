import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AppFeedbackService } from '@/services/Platform/AppFeedbacks/appFeedback.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { UpdateAppFeedbackStatusPayload } from '@/types/Platform/AppFeedbacks/appFeedback';

export const useUpdateAppFeedbackStatusMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: UpdateAppFeedbackStatusPayload }) => 
      AppFeedbackService.updateStatus(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
