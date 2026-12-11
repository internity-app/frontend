import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { MouService } from '@/services/School/Mous/mou.service';
import type { ApproveMouPayload, Mou, MouPayload, RejectMouPayload } from '@/types/School/Mous/mou';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { i18n } from '@/lib/plugins/i18n';
import { toast } from '@/lib/toast';

export class MouPartialSubmitError extends Error {
  readonly savedMou: Mou;
  readonly savedMessage: string;
  readonly submitError: AxiosError<ApiErrorResponse>;

  constructor(savedMou: Mou, savedMessage: string, submitError: AxiosError<ApiErrorResponse>) {
    super(submitError.message);
    this.name = 'MouPartialSubmitError';
    this.savedMou = savedMou;
    this.savedMessage = savedMessage;
    this.submitError = submitError;
  }
}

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

const useMouSaveAndSubmitHandlers = () => {
  const queryClient = useQueryClient();

  return {
    onSuccess: (res: { message: string }) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-mous'] });
    },
    onError: (error: AxiosError<ApiErrorResponse> | MouPartialSubmitError) => {
      if (error instanceof MouPartialSubmitError) {
        queryClient.invalidateQueries({ queryKey: ['school-mous'] });
        toast.info(error.savedMessage);
        toast.error(error.submitError.response?.data?.message || i18n.global.t('schoolMous.form.submitFailedAfterSave'));
        return;
      }
      toast.error(error.response?.data?.message as string);
    },
  };
};

export const useCreateMouMutation = () => {
  return useMutation({
    mutationFn: (payload: MouPayload) => MouService.createMou(payload),
    ...useMouMutationHandlers()
  });
};

export const useCreateAndSubmitMouMutation = () => {
  return useMutation({
    mutationFn: async (payload: MouPayload) => {
      const created = await MouService.createMou(payload);
      try {
        return await MouService.submitMou(created.data.id);
      } catch (error) {
        throw new MouPartialSubmitError(created.data, created.message, error as AxiosError<ApiErrorResponse>);
      }
    },
    ...useMouSaveAndSubmitHandlers(),
  });
};

export const useUpdateMouMutation = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: MouPayload }) => MouService.updateMou(id, payload),
    ...useMouMutationHandlers()
  });
};

export const useUpdateAndSubmitMouMutation = () => {
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: MouPayload }) => {
      const updated = await MouService.updateMou(id, payload);
      try {
        return await MouService.submitMou(id);
      } catch (error) {
        throw new MouPartialSubmitError(updated.data, updated.message, error as AxiosError<ApiErrorResponse>);
      }
    },
    ...useMouSaveAndSubmitHandlers(),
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
    mutationFn: ({ id, payload }: { id: number; payload?: ApproveMouPayload }) => MouService.approveMou(id, payload),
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
