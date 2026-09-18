import { QueryParams } from "./common";

export type AppFeedbackCategory = "bug" | "suggestion" | "other";

export type AppFeedbackStatus = "pending" | "in_investigation" | "resolved" | "rejected";

export type ClientType = "web" | "mobile";

export interface AppFeedbackQueryParams extends QueryParams {
  category?: string;
  status?: string;
  client_type?: string;
}

export interface AppFeedbackUser {
  id: number;
  username: string;
  full_name: string;
  email: string;
  avatar?: string | null;
}

export interface AppFeedbackScreenshot {
  id: number;
  url: string;
  original_name: string;
  mime_type: string;
  file_size: number;
}

export interface AppFeedback {
  id: number;
  client_type: ClientType;
  category: AppFeedbackCategory;
  title: string | null;
  description: string;
  device_info: Record<string, unknown> | null;
  logs: string | null;
  status: AppFeedbackStatus;
  admin_notes: string | null;
  ip_address: string | null;
  user_agent: string | null;
  user: AppFeedbackUser | null;
  screenshot: AppFeedbackScreenshot | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAppFeedbackPayload {
  client_type: ClientType;
  category: AppFeedbackCategory;
  title?: string;
  description: string;
  screenshot?: File | null;
  device_info?: Record<string, unknown> | null;
  logs?: string;
}

export interface UpdateAppFeedbackStatusPayload {
  status: AppFeedbackStatus;
  admin_notes?: string | null;
}
