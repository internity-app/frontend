import { useQuery } from '@tanstack/vue-query';
import { CoachingMonitoringService } from '@/services/School/CoachingMonitoring/coachingMonitoring.service';
import type { CoachingMonitoringFilters } from '@/types/School/CoachingMonitoring/coachingMonitoring';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCoachingMonitoringQuery = (filters: Ref<CoachingMonitoringFilters>) => {
  return useQuery({
    queryKey: ['school-coaching-monitoring', filters],
    queryFn: () => CoachingMonitoringService.getCoachingMonitoring(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCoachingMonitoringDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-coaching-monitoring', 'detail', id],
    queryFn: () => CoachingMonitoringService.getCoachingMonitoringById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCoachingMonitoringFilterOptionsQuery = () => {
  return useQuery({
    queryKey: ['school-coaching-monitoring', 'filter-options'],
    queryFn: () => CoachingMonitoringService.getFilterOptions(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
