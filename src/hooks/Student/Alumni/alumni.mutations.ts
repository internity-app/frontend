import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AlumniPortalService } from '@/services/Student/Alumni/alumni.service';
import type { StoreAlumniTracerPayload } from '@/types/Student/Alumni/alumni';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSubmitAlumniTracerMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: StoreAlumniTracerPayload) => AlumniPortalService.submitTracer(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-alumni'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
