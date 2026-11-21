import { useQuery } from '@tanstack/vue-query';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { PlatformSettingService } from '@/services/Platform/Settings/platformSetting.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const usePlatformSettingsQuery = (enabled: MaybeRefOrGetter<boolean> = true) => {
  return useQuery({
    queryKey: ['platform-settings'],
    queryFn: () => PlatformSettingService.getSettings(),
    enabled: () => toValue(enabled),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
