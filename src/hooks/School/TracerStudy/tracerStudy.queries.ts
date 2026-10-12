import { useQuery } from '@tanstack/vue-query';
import { TracerStudyService } from '@/services/School/TracerStudy/tracerStudy.service';
import type { TracerStudyFilters, TracerStudySummaryFilters } from '@/types/School/TracerStudy/tracerStudy';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useTracerStudiesQuery = (filters: Ref<TracerStudyFilters>) => {
  return useQuery({
    queryKey: ['school-tracer-study', 'list', filters],
    queryFn: () => TracerStudyService.getTracerStudies(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useTracerStudySummaryQuery = (filters: Ref<TracerStudySummaryFilters>) => {
  return useQuery({
    queryKey: ['school-tracer-study', 'summary', filters],
    queryFn: () => TracerStudyService.getSummary(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
