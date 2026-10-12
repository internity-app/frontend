import { useQuery } from '@tanstack/vue-query';
import { AppFeedbackService } from '@/services/Platform/AppFeedbacks/appFeedback.service';
import type { AppFeedbackFilters } from '@/types/Platform/AppFeedbacks/appFeedback';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useAppFeedbacksQuery = (filters: Ref<AppFeedbackFilters> | AppFeedbackFilters) => {
  return useQuery({
    queryKey: ['appFeedbacks', filters],
    queryFn: () => AppFeedbackService.getAppFeedbacks(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAppFeedbackDetailQuery = (id: Ref<number | string | null> | number | string) => {
  return useQuery({
    queryKey: ['appFeedback', id],
    queryFn: () => AppFeedbackService.getAppFeedbackDetail(unref(id) as number | string),
    enabled: () => !!unref(id),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
