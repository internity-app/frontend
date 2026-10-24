import { useQuery } from '@tanstack/vue-query';
import { SchoolWorkScheduleService } from '@/services/School/WorkSchedules/workSchedule.service';
import type { SchoolWorkScheduleFilters } from '@/types/School/WorkSchedules/workSchedule';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSchoolWorkSchedulesQuery = (filters: Ref<SchoolWorkScheduleFilters>) => {
  return useQuery({
    queryKey: ['school-work-schedules', filters],
    queryFn: () => SchoolWorkScheduleService.getWorkSchedules(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSchoolWorkScheduleDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-work-schedules', 'detail', id],
    queryFn: () => SchoolWorkScheduleService.getWorkScheduleById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
