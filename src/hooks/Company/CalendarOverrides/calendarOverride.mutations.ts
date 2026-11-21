import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CalendarOverrideService } from '@/services/Company/CalendarOverrides/calendarOverride.service';
import type { CalendarOverridePayload, UpdateCalendarOverridePayload } from '@/types/Company/CalendarOverrides/calendarOverride';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateCalendarOverrideMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CalendarOverridePayload) => CalendarOverrideService.createOverride(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-calendar-overrides'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendances'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['today-attendance'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateCalendarOverrideMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateCalendarOverridePayload }) =>
      CalendarOverrideService.updateOverride(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-calendar-overrides'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendances'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['today-attendance'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteCalendarOverrideMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CalendarOverrideService.deleteOverride(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-calendar-overrides'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendances'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['today-attendance'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
