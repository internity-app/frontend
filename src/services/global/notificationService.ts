import { api } from "@/lib/api";
import {
  AppNotification,
  UnreadNotificationCountResponse,
  PaginatedMeta,
  QueryParams,
} from "@/types";
import {
  BatchReadNotificationPayload,
  BatchDeleteNotificationPayload,
  RegisterDeviceTokenPayload,
} from "@/schemas/global/notificationSchema";


export const notificationService = {
  getNotifications: async (params?: QueryParams) => {
    return await api.get<{ data: AppNotification[]; meta?: PaginatedMeta }>("/v1/notifications", { params });
  },

  getUnreadCount: async () => {
    return await api.get<UnreadNotificationCountResponse>("/v1/notifications/unread-count");
  },

  markAsRead: async (id: number | string) => {
    return await api.patch<{ message: string }>(`/v1/notifications/${id}/read`);
  },

  batchRead: async (payload: BatchReadNotificationPayload) => {
    return await api.post<{ data: { affected_count: number }; message: string }>("/v1/notifications/batch-read", payload);
  },

  batchDelete: async (payload: BatchDeleteNotificationPayload) => {
    return await api.post<{ data: { affected_count: number }; message: string }>("/v1/notifications/batch-delete", payload);
  },

  deleteNotification: async (id: number | string) => {
    return await api.delete<{ message: string }>(`/v1/notifications/${id}`);
  },

  registerDeviceToken: async (payload: RegisterDeviceTokenPayload) => {
    return await api.post<{ message: string }>("/v1/notifications/device-token", {
      ...payload,
    });
  },
};