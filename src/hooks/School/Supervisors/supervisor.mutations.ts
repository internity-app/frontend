import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SupervisorService } from '@/services/School/Supervisors/supervisor.service';
import type { SupervisorPayload } from '@/types/School/Supervisors/supervisor';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateSupervisorMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: SupervisorPayload) => SupervisorService.createSupervisor(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-supervisors'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateSupervisorMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<SupervisorPayload> }) => 
      SupervisorService.updateSupervisor(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-supervisors'] });
      queryClient.invalidateQueries({ queryKey: ['school-supervisors', 'detail'] });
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
      queryClient.invalidateQueries({ queryKey: ['school-supervisors'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
