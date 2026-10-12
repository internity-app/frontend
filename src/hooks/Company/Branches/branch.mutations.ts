import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { BranchService } from '@/services/Company/Branches/branch.service';
import type { BranchPayload, UpdateBranchPayload } from '@/types/Company/Branches/branch';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateBranchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BranchPayload) => BranchService.createBranch(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-branches'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateBranchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateBranchPayload }) =>
      BranchService.updateBranch(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-branches'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteBranchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => BranchService.deleteBranch(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-branches'] });
      queryClient.invalidateQueries({ queryKey: ['company-geofences'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
