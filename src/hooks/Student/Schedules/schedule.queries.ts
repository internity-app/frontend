import { useQuery } from '@tanstack/vue-query';
import { StudentOwnScheduleService } from '@/services/Student/Schedules/schedule.service';
import type { StudentMonthlyScheduleParams } from '@/types/Student/Schedules/schedule';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useStudentMonthlyScheduleQuery = (params: Ref<StudentMonthlyScheduleParams>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['student-schedules', 'monthly', params],
    queryFn: () => StudentOwnScheduleService.getMonthlySchedule(params.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
