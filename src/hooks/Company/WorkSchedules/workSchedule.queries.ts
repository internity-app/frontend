import { useQuery } from '@tanstack/vue-query';
import { WorkScheduleService } from '@/services/Company/WorkSchedules/workSchedule.service';
import type { WorkScheduleFilters } from '@/types/Company/WorkSchedules/workSchedule';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useWorkSchedulesQuery = (filters: Ref<WorkScheduleFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-work-schedules', filters],
    queryFn: () => WorkScheduleService.getWorkSchedules(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useWorkScheduleDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-work-schedules', 'detail', id],
    queryFn: () => WorkScheduleService.getWorkScheduleById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
