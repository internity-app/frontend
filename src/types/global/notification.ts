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



