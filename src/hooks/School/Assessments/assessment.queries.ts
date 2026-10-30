import { useQuery } from '@tanstack/vue-query';
import { AssessmentService } from '@/services/School/Assessments/assessment.service';
import type { AssessmentFilters } from '@/types/School/Assessments/assessment';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useAssessmentsQuery = (filters: Ref<AssessmentFilters>) => {
  return useQuery({
    queryKey: ['school-assessments', filters],
    queryFn: () => AssessmentService.getAssessments(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAssessmentDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-assessments', 'detail', id],
    queryFn: () => AssessmentService.getAssessmentById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAssessmentFormOptionsQuery = (placementId: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-assessments', 'form-options', placementId],
    queryFn: () => AssessmentService.getFormOptions(placementId.value as number),
    enabled: () => !!placementId.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
