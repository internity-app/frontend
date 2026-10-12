export interface LoginHistoryUser {
  id: number;
  username: string;
  full_name: string;
  email: string;
}

export interface LoginHistory {
  id: number;
  user: LoginHistoryUser | null;
  ip_address: string;
  user_agent: string;
  login_at: string;
  logout_at: string | null;
}

export interface LoginHistoryFilters {
  search?: string;
  user_id?: number | string;
  page?: number;
  per_page?: number;
}
