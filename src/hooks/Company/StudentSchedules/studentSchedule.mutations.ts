import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentScheduleService } from '@/services/Company/StudentSchedules/studentSchedule.service';
import type { OverrideSchedulePayload } from '@/types/Company/StudentSchedules/studentSchedule';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useOverrideScheduleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OverrideSchedulePayload) => StudentScheduleService.overrideSchedule(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-student-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['student-attendances'] });
      queryClient.invalidateQueries({ queryKey: ['student-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
