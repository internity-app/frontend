import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SchoolWorkScheduleService } from '@/services/School/WorkSchedules/workSchedule.service';
import type { SchoolWorkSchedulePayload, UpdateSchoolWorkSchedulePayload } from '@/types/School/WorkSchedules/workSchedule';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

// Form penempatan membaca jadwal dari form-options, jadi cache-nya ikut dibuang.
const useInvalidate = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['school-work-schedules'] });
    queryClient.invalidateQueries({ queryKey: ['school-placements', 'form-options'] });
  };
};

export const useCreateSchoolWorkScheduleMutation = () => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (payload: SchoolWorkSchedulePayload) => SchoolWorkScheduleService.createWorkSchedule(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateSchoolWorkScheduleMutation = () => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSchoolWorkSchedulePayload }) =>
      SchoolWorkScheduleService.updateWorkSchedule(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteSchoolWorkScheduleMutation = () => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (id: number) => SchoolWorkScheduleService.deleteWorkSchedule(id),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
