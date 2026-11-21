import { useQuery } from '@tanstack/vue-query';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { SchoolSettingService } from '@/services/School/Settings/schoolSetting.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useSchoolSettingsQuery = (enabled: MaybeRefOrGetter<boolean> = true) => {
  return useQuery({
    queryKey: ['school-settings'],
    queryFn: () => SchoolSettingService.getSettings(),
    enabled: () => toValue(enabled),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
