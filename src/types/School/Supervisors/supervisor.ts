export interface Supervisor {
  id: number;
  user_id: number;
  employee_number: string;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  roles: string[];
  majors: Array<{ id: number; code: string; name: string }>;
  homeroom_class: { id: number; name: string; level: number } | null;
  created_at: string | null;
}

export interface SupervisorFilters {
  page?: number;
  per_page?: number;
  search?: string;
  permission?: string;
  role_id?: number;
  has_role?: boolean;
}

export interface SupervisorPayload {
  employee_number: string;
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  password?: string;
}

export type UpdateSupervisorPayload = Partial<Omit<SupervisorPayload, 'email'>> & {
  email?: string | null;
  is_active?: boolean;
};
