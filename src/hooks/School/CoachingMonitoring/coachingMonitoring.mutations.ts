import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CoachingMonitoringService } from '@/services/School/CoachingMonitoring/coachingMonitoring.service';
import type { CoachingMonitoringPayload, CoachingMonitoringUpdatePayload } from '@/types/School/CoachingMonitoring/coachingMonitoring';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateCoachingMonitoringMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CoachingMonitoringPayload) => CoachingMonitoringService.createCoachingMonitoring(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-coaching-monitoring'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateCoachingMonitoringMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CoachingMonitoringUpdatePayload }) =>
      CoachingMonitoringService.updateCoachingMonitoring(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-coaching-monitoring'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteCoachingMonitoringMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CoachingMonitoringService.deleteCoachingMonitoring(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-coaching-monitoring'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
