import { User } from "@/types/global/user";

export interface AuditLog {
  id: number;
  user?: User | null;
  table_name: string;
  record_id: number;
  action: string;
  old_value?: Record<string, string | number | boolean | null> | null;
  new_value?: Record<string, string | number | boolean | null> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface LoginHistory {
  id: number;
  user?: User;
  ip_address?: string | null;
  user_agent?: string | null;
  login_at: string;
  logout_at?: string | null;
}