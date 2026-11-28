import type { BadgeVariants } from '@/components/ui/badge';
import type { User } from '@/types/Authentication/Auth';

export type AppFeedbackCategory = 'bug' | 'suggestion' | 'other';
export type AppFeedbackStatus = 'pending' | 'in_investigation' | 'resolved' | 'rejected';
export type ClientType = 'web' | 'mobile';

export const APP_FEEDBACK_STATUS_VARIANTS: Record<AppFeedbackStatus, BadgeVariants['variant']> = {
  pending: 'warning',
  in_investigation: 'teal',
  resolved: 'success',
  rejected: 'destructive',
};

export interface AppFeedbackAttachment {
  id: number;
  file_path: string;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
}

export const APP_FEEDBACK_MAX_ATTACHMENTS = 5;
export const APP_FEEDBACK_ATTACHMENT_MAX_SIZE = 5120 * 1024;
export const APP_FEEDBACK_ATTACHMENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface AppFeedback {
  id: number;
  user_id: number;
  client_type: ClientType;
  category: AppFeedbackCategory;
  title: string | null;
  description: string;
  status: AppFeedbackStatus;
  admin_notes?: string;
  device_info?: Record<string, unknown>;
  logs?: unknown;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  updated_at: string;
  user?: User;
  attachments: AppFeedbackAttachment[];
}

export interface StoreAppFeedbackPayload {
  category: AppFeedbackCategory;
  title?: string;
  description: string;
  client_type?: ClientType;
  attachments?: File[];
}

export interface AppFeedbackFilters {
  status?: AppFeedbackStatus | 'all';
  category?: AppFeedbackCategory | 'all';
  client_type?: ClientType | 'all';
  search?: string;
  page?: number;
  per_page?: number;
}
