import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SupervisorService } from '@/services/Company/Supervisors/supervisor.service';
import type { SupervisorPayload, UpdateSupervisorPayload } from '@/types/Company/Supervisors/supervisor';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateSupervisorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SupervisorPayload) => SupervisorService.createSupervisor(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-supervisors'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateSupervisorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSupervisorPayload }) => SupervisorService.updateSupervisor(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-supervisors'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteSupervisorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => SupervisorService.deleteSupervisor(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-supervisors'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
