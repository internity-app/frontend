import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  ActivePlatformAnnouncementResponse,
  PlatformAnnouncement,
  PlatformAnnouncementFilters,
  StorePlatformAnnouncementPayload,
  UpdatePlatformAnnouncementPayload,
} from '@/types/Platform/Announcements/platformAnnouncement';

export const PlatformAnnouncementService = {
  async getActiveAnnouncement(): Promise<ActivePlatformAnnouncementResponse> {
    const response = await api.get<ActivePlatformAnnouncementResponse>('/v1/platform/announcements/active', {
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
      params: {
        _t: Date.now(),
      },
    });
    return response.data;
  },

  async markAsRead(id: number | string): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>(`/v1/platform/announcements/${id}/read`);
    return response.data;
  },

  async getPlatformAnnouncements(filters?: PlatformAnnouncementFilters): Promise<ApiResponse<ApiPaginationResponse<PlatformAnnouncement>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<PlatformAnnouncement>>>('/v1/platform/announcements', { params: filters });
    return response.data;
  },

  async getAnnouncementDetail(id: number | string): Promise<ApiResponse<PlatformAnnouncement>> {
    const response = await api.get<ApiResponse<PlatformAnnouncement>>(`/v1/platform/announcements/${id}`);
    return response.data;
  },

  async createAnnouncement(payload: StorePlatformAnnouncementPayload): Promise<ApiResponse<PlatformAnnouncement>> {
    const response = await api.post<ApiResponse<PlatformAnnouncement>>('/v1/platform/announcements', payload);
    return response.data;
  },

  async updateAnnouncement(id: number | string, payload: UpdatePlatformAnnouncementPayload): Promise<ApiResponse<PlatformAnnouncement>> {
    const response = await api.put<ApiResponse<PlatformAnnouncement>>(`/v1/platform/announcements/${id}`, payload);
    return response.data;
  },

  async deleteAnnouncement(id: number | string): Promise<ApiResponse> {
    const response = await api.delete<ApiResponse>(`/v1/platform/announcements/${id}`);
    return response.data;
  },

  async activateAnnouncement(id: number | string): Promise<ApiResponse<PlatformAnnouncement>> {
    const response = await api.post<ApiResponse<PlatformAnnouncement>>(`/v1/platform/announcements/${id}/activate`);
    return response.data;
  },

  async deactivateAnnouncement(id: number | string): Promise<ApiResponse<PlatformAnnouncement>> {
    const response = await api.post<ApiResponse<PlatformAnnouncement>>(`/v1/platform/announcements/${id}/deactivate`);
    return response.data;
  },
};
