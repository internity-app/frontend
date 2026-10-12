import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AppVersionService } from '@/services/Platform/AppVersions/appVersion.service';
import type { AppVersionPayload, UpdateAppVersionPayload } from '@/types/Platform/AppVersions/appVersion';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const invalidate = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['platform-app-versions'] });
  queryClient.invalidateQueries({ queryKey: ['app-versions-changelog'] });
  queryClient.invalidateQueries({ queryKey: ['app-versions-check'] });
};

export const useCreateAppVersionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AppVersionPayload) => AppVersionService.createVersion(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateAppVersionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateAppVersionPayload }) => AppVersionService.updateVersion(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
