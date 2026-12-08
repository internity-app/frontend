import { useQuery } from '@tanstack/vue-query';
import { FeedbackService } from '@/services/School/Feedbacks/feedback.service';
import type { FeedbackFilters, FeedbackResponseFilters } from '@/types/School/Feedbacks/feedback';
import { toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useFeedbacksQuery = (filters: Ref<FeedbackFilters>) => {
  return useQuery({
    queryKey: ['school-feedbacks', filters],
    queryFn: () => FeedbackService.getFeedbacks(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useFeedbackDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-feedbacks', 'detail', id],
    queryFn: () => FeedbackService.getFeedbackById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};

export const useFeedbackReportQuery = (id: Ref<number | null>, enabled?: MaybeRefOrGetter<boolean>) => {
  return useQuery({
    queryKey: ['school-feedbacks', 'report', id],
    queryFn: () => FeedbackService.getFeedbackReport(id.value as number),
    enabled: () => !!id.value && (enabled === undefined ? true : toValue(enabled)),
    throwOnError: onQueryError,
  });
};

export const useFeedbackResponsesQuery = (filters: Ref<FeedbackResponseFilters>, enabled?: MaybeRefOrGetter<boolean>) => {
  return useQuery({
    queryKey: ['school-feedback-responses', filters],
    queryFn: () => FeedbackService.getFeedbackResponses(filters.value),
    enabled,
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useFeedbackResponseDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-feedback-responses', 'detail', id],
    queryFn: () => FeedbackService.getFeedbackResponseById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};

export const useFillableFeedbacksQuery = () => {
  return useQuery({
    queryKey: ['school-fillable-feedbacks'],
    queryFn: () => FeedbackService.getFillableFeedbacks(),
    throwOnError: onQueryError,
  });
};

export const useFillableFeedbackDetailQuery = (id: Ref<number | null>, internshipPlacementId: Ref<number | undefined>) => {
  return useQuery({
    queryKey: ['school-fillable-feedbacks', 'detail', id, internshipPlacementId],
    queryFn: () => FeedbackService.getFillableFeedbackById(id.value as number, internshipPlacementId.value),
    enabled: () => !!id.value,
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};
