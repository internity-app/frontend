import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AllocationService } from '@/services/Company/Allocations/allocation.service';
import type { AllocationPayload } from '@/types/Company/Allocations/allocation';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useUpdateAllocationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AllocationPayload }) =>
      AllocationService.updateAllocation(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-allocations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
