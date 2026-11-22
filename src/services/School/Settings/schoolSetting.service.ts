import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { SchoolSetting, SettingKey, UpdateSettingPayload } from '@/types/Common/setting';

export const SchoolSettingService = {
  getSettings: async () => {
    const response = await api.get<ApiResponse<SchoolSetting[]>>('v1/school/settings');
    return response.data;
  },

  updateSetting: async (key: SettingKey, payload: UpdateSettingPayload) => {
    const response = await api.patch<ApiResponse<SchoolSetting>>(`v1/school/settings/${key}`, payload);
    return response.data;
  },
};
