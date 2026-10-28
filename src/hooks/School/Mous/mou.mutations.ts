import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { MouService } from '@/services/School/Mous/mou.service';
import type { ExternalMouPayload, MouPayload, RejectMouPayload } from '@/types/School/Mous/mou';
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
    mutationFn: ({ id, payload }: { id: number; payload: Partial<MouPayload> }) => MouService.updateMou(id, payload),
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
  return useMutation({
    mutationFn: (id: number) => MouService.approveMou(id),
    ...useMouMutationHandlers()
  });
};

export const useRejectMouMutation = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: RejectMouPayload }) => MouService.rejectMou(id, payload),
    ...useMouMutationHandlers()
  });
};

export const useUploadExternalMouMutation = () => {
  return useMutation({
    mutationFn: (payload: ExternalMouPayload) => MouService.uploadExternalMou(payload),
    ...useMouMutationHandlers()
  });
};
