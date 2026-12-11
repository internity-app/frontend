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
}

export interface BulkReadNotificationsPayload {
  notification_ids?: number[];
  all?: boolean;
}

export interface BulkDeleteNotificationsPayload {
  notification_ids?: number[];
  clear_read?: boolean;
}

export const NOTIFICATION_TYPES = [
  'Attendance',
  'AttendanceReminder',
  'DailyReport',
  'DailyReportReminder',
  'PlacementDraftHoldReminder',
  'Leave',
  'Announcement',
  'Chat',
  'General',
] as const;

export interface NotificationFilters {
  page?: number;
  per_page?: number;
  is_read?: boolean;
  type?: string;
  search?: string;
}
