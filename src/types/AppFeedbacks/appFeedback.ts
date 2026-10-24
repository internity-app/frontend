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

export interface AppFeedbackScreenshot {
  id: number;
  url: string;
  original_name: string;
  mime_type: string;
  file_size: number;
}

export const APP_FEEDBACK_SCREENSHOT_MAX_SIZE = 5120 * 1024;
export const APP_FEEDBACK_SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface AppFeedback {
  id: number;
  user_id: number;
  client_type: ClientType;
  category: AppFeedbackCategory;
  title: string;
  description: string;
  status: AppFeedbackStatus;
  admin_notes?: string;
  file_id?: number;
  device_info?: Record<string, unknown>;
  logs?: unknown;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  updated_at: string;
  user?: User;
  screenshot?: AppFeedbackScreenshot | null;
}

export interface StoreAppFeedbackPayload {
  category: AppFeedbackCategory;
  title: string;
  description: string;
  client_type?: ClientType;
  screenshot?: File | null;
}

export interface AppFeedbackFilters {
  status?: AppFeedbackStatus | 'all';
  category?: AppFeedbackCategory | 'all';
  client_type?: ClientType | 'all';
  search?: string;
  page?: number;
  per_page?: number;
}
