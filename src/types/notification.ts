export interface AppNotification {
  id: number;
  user_id: number;
  title: string;
  content: string;
  body: string;
  type: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface UnreadNotificationCountResponse {
  unread_count: number;
}

export interface BatchReadNotificationPayload {
  notification_ids?: number[];
  all?: boolean;
}

export interface BatchDeleteNotificationPayload {
  notification_ids?: number[];
  clear_read?: boolean;
}

export interface RegisterDeviceTokenPayload {
  fcm_token: string;
  device_type?: 'Android' | 'iOS' | 'Web';
}