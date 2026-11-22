import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AppNotification,
  BulkDeleteNotificationsPayload,
  BulkReadNotificationsPayload,
  FcmTokenPayload,
  NotificationFilters,
} from '@/types/Notifications/notification';

export const NotificationService = {
  async getNotifications(filters?: NotificationFilters): Promise<ApiResponse<ApiPaginationResponse<AppNotification>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AppNotification>>>('/v1/notifications', { params: filters });
    return response.data;
  },

  async getUnreadCount(): Promise<ApiResponse<{ unread_count: number }>> {
    const response = await api.get<ApiResponse<{ unread_count: number }>>('/v1/notifications/unread-count');
    return response.data;
  },

  async markAsRead(id: number | string): Promise<ApiResponse> {
    const response = await api.patch<ApiResponse>(`/v1/notifications/${id}/read`);
    return response.data;
  },

  async bulkRead(payload: BulkReadNotificationsPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/notifications/bulk-read', payload);
    return response.data;
  },

  async bulkDelete(payload: BulkDeleteNotificationsPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/notifications/bulk-delete', payload);
    return response.data;
  },

  async deleteNotification(id: number | string): Promise<ApiResponse> {
    const response = await api.delete<ApiResponse>(`/v1/notifications/${id}`);
    return response.data;
  },

  async registerDeviceToken(payload: FcmTokenPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/notifications/device-token', payload);
    return response.data;
  },
};
