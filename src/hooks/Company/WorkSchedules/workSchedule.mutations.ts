import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { WorkScheduleService } from '@/services/Company/WorkSchedules/workSchedule.service';
import type { WorkSchedulePayload, UpdateWorkSchedulePayload } from '@/types/Company/WorkSchedules/workSchedule';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateWorkScheduleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: WorkSchedulePayload) => WorkScheduleService.createWorkSchedule(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-work-schedules'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateWorkScheduleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateWorkSchedulePayload }) =>
      WorkScheduleService.updateWorkSchedule(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-work-schedules'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteWorkScheduleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => WorkScheduleService.deleteWorkSchedule(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-work-schedules'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
