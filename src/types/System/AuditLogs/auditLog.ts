export interface AuditLogUser {
  id: number;
  username: string;
  full_name: string;
  email: string;
}

export interface AuditLog {
  id: number;
  user: AuditLogUser | null;
  table_name: string;
  record_id: number;
  action: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

export interface AuditLogFilters {
  search?: string;
  page?: number;
  per_page?: number;
}
