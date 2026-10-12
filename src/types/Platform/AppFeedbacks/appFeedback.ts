import type { User } from '@/types/Authentication/Auth';
import type { AppFeedbackScreenshot } from '@/types/AppFeedbacks/appFeedback';

export type AppFeedbackCategory = 'bug' | 'suggestion' | 'other';
export type AppFeedbackStatus = 'pending' | 'in_investigation' | 'resolved' | 'rejected';
export type ClientType = 'web' | 'mobile';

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

export interface UpdateAppFeedbackStatusPayload {
  status: AppFeedbackStatus;
  admin_notes?: string;
}

export interface AppFeedbackFilters {
  status?: AppFeedbackStatus | '';
  category?: AppFeedbackCategory | '';
  client_type?: ClientType | '';
  search?: string;
  page?: number;
  per_page?: number;
}

