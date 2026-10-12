import { useQuery } from '@tanstack/vue-query';
import { UserAppFeedbackService } from '@/services/AppFeedbacks/appFeedback.service';
import type { AppFeedbackFilters } from '@/types/AppFeedbacks/appFeedback';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useUserAppFeedbacksQuery = (filters: Ref<AppFeedbackFilters> | AppFeedbackFilters) => {
  return useQuery({
    queryKey: ['userAppFeedbacks', filters],
    queryFn: () => UserAppFeedbackService.getUserFeedbacks(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useUserAppFeedbackDetailQuery = (id: Ref<number | string> | number | string) => {
  return useQuery({
    queryKey: ['userAppFeedback', id],
    queryFn: () => UserAppFeedbackService.getUserFeedbackDetail(unref(id)),
    enabled: !!unref(id),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
