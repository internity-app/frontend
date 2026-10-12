import { useQuery } from '@tanstack/vue-query';
import { CompanyFeedbackResponseService } from '@/services/Company/FeedbackResponses/feedbackResponse.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useCompanyFillableFeedbacksQuery = () => {
  return useQuery({
    queryKey: ['company-fillable-feedbacks'],
    queryFn: () => CompanyFeedbackResponseService.getFillableFeedbacks(),
    throwOnError: onQueryError,
  });
};

export const useCompanyFeedbackDetailQuery = (id: Ref<number | null>, internshipPlacementId: Ref<number | undefined>) => {
  return useQuery({
    queryKey: ['company-fillable-feedbacks', 'detail', id, internshipPlacementId],
    queryFn: () => CompanyFeedbackResponseService.getFillableFeedbackById(id.value as number, internshipPlacementId.value),
    enabled: () => !!id.value,
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};
