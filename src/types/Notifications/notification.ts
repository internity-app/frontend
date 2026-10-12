export interface AppNotification {
  id: number;
  user_id: number;
  title: string;
  body: string;
  content: string;
  type: string;
  is_read: boolean;
  read_at: string | null;
  data: Record<string, unknown>;
  created_at: string;
}

export interface FcmTokenPayload {
  fcm_token: string;
  device_type?: 'Android' | 'iOS' | 'Web';
}

export interface BatchReadNotificationsPayload {
  notification_ids?: number[];
  all?: boolean;
}

export interface BatchDeleteNotificationsPayload {
  notification_ids?: number[];
  clear_read?: boolean;
}

export interface NotificationFilters {
  page?: number;
  per_page?: number;
  is_read?: boolean;
}
