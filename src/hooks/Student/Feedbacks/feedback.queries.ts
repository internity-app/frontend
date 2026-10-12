import { useQuery } from '@tanstack/vue-query';
import { StudentFeedbackService } from '@/services/Student/Feedbacks/feedback.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentFeedbacksQuery = (placementId: Ref<number | undefined>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['student-feedbacks', placementId],
    queryFn: () => StudentFeedbackService.getFeedbacks(placementId.value ? { internship_placement_id: placementId.value } : undefined),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useStudentFeedbackDetailQuery = (id: Ref<number | null>, placementId: Ref<number | undefined>) => {
  return useQuery({
    queryKey: ['student-feedbacks', 'detail', id, placementId],
    queryFn: () => StudentFeedbackService.getFeedbackById(id.value as number, placementId.value ? { internship_placement_id: placementId.value } : undefined),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
