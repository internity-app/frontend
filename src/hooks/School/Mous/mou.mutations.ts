import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { MouService } from '@/services/School/Mous/mou.service';
import type { MouPayload, RejectMouPayload } from '@/types/School/Mous/mou';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const useMouMutationHandlers = () => {
  const queryClient = useQueryClient();

  return {
    onSuccess: (res: { message: string }) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-mous'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  };
};

export const useCreateMouMutation = () => {
  return useMutation({
    mutationFn: (payload: MouPayload) => MouService.createMou(payload),
    ...useMouMutationHandlers()
  });
};

export const useUpdateMouMutation = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: MouPayload }) => MouService.updateMou(id, payload),
    ...useMouMutationHandlers()
  });
};

export const useSubmitMouMutation = () => {
  return useMutation({
    mutationFn: (id: number) => MouService.submitMou(id),
    ...useMouMutationHandlers()
  });
};

export const useApproveMouMutation = () => {
  const queryClient = useQueryClient();
  const handlers = useMouMutationHandlers();

  return useMutation({
    mutationFn: (id: number) => MouService.approveMou(id),
    onSuccess: (res) => {
      handlers.onSuccess(res);
      queryClient.invalidateQueries({ queryKey: ['school-companies'] });
      queryClient.invalidateQueries({ queryKey: ['school-company-detail'] });
    },
    onError: handlers.onError,
  });
};

export const useRejectMouMutation = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: RejectMouPayload }) => MouService.rejectMou(id, payload),
    ...useMouMutationHandlers()
  });
};

export const useDeleteMouMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => MouService.deleteMou(id),
    onSuccess: (res, id) => {
      toast.success(res.message);
      queryClient.removeQueries({ queryKey: ['school-mous', 'detail', id] });
      queryClient.invalidateQueries({ queryKey: ['school-mous', 'list'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
