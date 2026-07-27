import { User } from "./auth";
import { Major } from "./school";
import { FileEntry } from "./common";

export interface Announcement {
  id: number;
  title: string;
  content: string;
  type?: string;
  target_type?: string;
  is_active: boolean;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  author?: User;
  target_major?: Major | null;
  majors?: Major[];
  attachments?: FileEntry[];
  attachment?: FileEntry | string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  user?: User;
  table_name: string;
  record_id: number;
  action: string;
  old_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface LoginHistory {
  id: number;
  user_id: number;
  user?: User;
  ip_address?: string | null;
  user_agent?: string | null;
  login_at: string;
  logout_at?: string | null;
  created_at?: string;
}
