import { useQuery } from '@tanstack/vue-query';
import { CalendarOverrideService } from '@/services/Company/CalendarOverrides/calendarOverride.service';
import type { CalendarOverrideFilters } from '@/types/Company/CalendarOverrides/calendarOverride';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCalendarOverridesQuery = (filters: Ref<CalendarOverrideFilters>) => {
  return useQuery({
    queryKey: ['company-calendar-overrides', filters],
    queryFn: () => CalendarOverrideService.getOverrides(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCalendarOverrideDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-calendar-overrides', 'detail', id],
    queryFn: () => CalendarOverrideService.getOverrideById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
