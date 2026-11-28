import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SupervisorService } from '@/services/School/Supervisors/supervisor.service';
import { saveDownloadedFile } from '@/lib/file';
import type { DuplicateStrategy } from '@/types/School/Companies/company';
import type { SupervisorPayload, UpdateSupervisorPayload } from '@/types/School/Supervisors/supervisor';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse, ImportFileFormat } from '@/types/api';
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
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSupervisorPayload }) => 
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

export const useImportSupervisorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, duplicate_strategy, initial_password }: { file: File; duplicate_strategy: DuplicateStrategy; initial_password: string }) =>
      SupervisorService.importSupervisors(file, duplicate_strategy, initial_password),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['importBatches'] });
      queryClient.invalidateQueries({ queryKey: ['school-supervisors'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDownloadSupervisorImportTemplateMutation = () => {
  return useMutation({
    mutationFn: (format: ImportFileFormat) => SupervisorService.downloadImportTemplate(format),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
