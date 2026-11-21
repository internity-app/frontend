import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SchoolSettingService } from '@/services/School/Settings/schoolSetting.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { SettingKey, UpdateSettingPayload } from '@/types/Common/setting';

export const useUpdateSchoolSettingMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, payload }: { key: SettingKey; payload: UpdateSettingPayload }) =>
      SchoolSettingService.updateSetting(key, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-settings'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
