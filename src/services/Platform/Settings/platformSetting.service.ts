import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { PlatformSetting, SettingKey, UpdateSettingPayload } from '@/types/Common/setting';

export const PlatformSettingService = {
  getSettings: async () => {
    const response = await api.get<ApiResponse<PlatformSetting[]>>('v1/platform/settings');
    return response.data;
  },

  updateSetting: async (key: SettingKey, payload: UpdateSettingPayload) => {
    const response = await api.patch<ApiResponse<PlatformSetting>>(`v1/platform/settings/${key}`, payload);
    return response.data;
  },
};
