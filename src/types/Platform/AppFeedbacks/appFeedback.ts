import type { AppFeedbackCategory, AppFeedbackStatus, ClientType } from '@/types/AppFeedbacks/appFeedback';

export type { AppFeedback, AppFeedbackCategory, AppFeedbackStatus, ClientType } from '@/types/AppFeedbacks/appFeedback';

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
