import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { SchoolProfile, UpdateSchoolProfilePayload } from '@/types/School/Profile/schoolProfile';

export const SchoolProfileService = {
  async getProfile() {
    const response = await api.get<ApiResponse<SchoolProfile>>('v1/school/profile');
    return response.data;
  },

  async updateProfile(payload: UpdateSchoolProfilePayload) {
    const response = await api.put<ApiResponse<SchoolProfile>>('v1/school/profile', payload);
    return response.data;
  }
};
