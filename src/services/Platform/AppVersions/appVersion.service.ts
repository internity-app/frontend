import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AppVersion,
  AppVersionChangelogItem,
  AppVersionChangelogParams,
  AppVersionCheckParams,
  AppVersionCheckResult,
  AppVersionFilters,
  AppVersionPayload,
  UpdateAppVersionPayload,
} from '@/types/Platform/AppVersions/appVersion';

export const AppVersionService = {
  // Admin (butuh app-versions:*)
  getVersions: async (params?: AppVersionFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AppVersion>>>('v1/platform/app-versions', { params });
    return response.data;
  },

  getVersionById: async (id: number) => {
    const response = await api.get<ApiResponse<AppVersion>>(`v1/platform/app-versions/${id}`);
    return response.data;
  },

  createVersion: async (payload: AppVersionPayload) => {
    const response = await api.post<ApiResponse<AppVersion>>('v1/platform/app-versions', payload);
    return response.data;
  },

  updateVersion: async (id: number, payload: UpdateAppVersionPayload) => {
    const response = await api.put<ApiResponse<AppVersion>>(`v1/platform/app-versions/${id}`, payload);
    return response.data;
  },

  // Publik (throttle public-info): catatan rilis versi aktif
  getChangelog: async (params?: AppVersionChangelogParams) => {
    const response = await api.get<ApiResponse<AppVersionChangelogItem[]>>('v1/app-versions/changelog', { params });
    return response.data;
  },

  // Publik: status pembaruan untuk platform dan build tertentu
  checkVersion: async (params: AppVersionCheckParams) => {
    const response = await api.get<ApiResponse<AppVersionCheckResult>>('v1/app-versions/check', { params });
    return response.data;
  },
};
