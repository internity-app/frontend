import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlatformSettingService } from '@/services/Platform/Settings/platformSetting.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { SettingKey, UpdateSettingPayload } from '@/types/Common/setting';

export const useUpdatePlatformSettingMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, payload }: { key: SettingKey; payload: UpdateSettingPayload }) =>
      PlatformSettingService.updateSetting(key, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-settings'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
