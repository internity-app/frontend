import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentPairingService } from '@/services/Student/Pairing/pairing.service';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useGeneratePairingTokenMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => StudentPairingService.generateToken(),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-pairing', 'active-token'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
