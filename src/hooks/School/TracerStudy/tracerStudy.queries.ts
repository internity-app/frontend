import { useQuery } from '@tanstack/vue-query';
import { TracerStudyService } from '@/services/School/TracerStudy/tracerStudy.service';
import type { TracerStudyFilters, TracerStudySummaryFilters } from '@/types/School/TracerStudy/tracerStudy';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useTracerStudyFilterOptionsQuery = () => {
  return useQuery({
    queryKey: ['school-tracer-study', 'filter-options'],
    queryFn: () => TracerStudyService.getFilterOptions(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useTracerStudiesQuery = (filters: Ref<TracerStudyFilters>, enabled?: MaybeRefOrGetter<boolean>) => {
  return useQuery({
    queryKey: ['school-tracer-study', 'list', filters],
    queryFn: () => TracerStudyService.getTracerStudies(filters.value),
    enabled,
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useTracerStudySummaryQuery = (filters: Ref<TracerStudySummaryFilters>, enabled?: MaybeRefOrGetter<boolean>) => {
  return useQuery({
    queryKey: ['school-tracer-study', 'summary', filters],
    queryFn: () => TracerStudyService.getSummary(filters.value),
    enabled,
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
