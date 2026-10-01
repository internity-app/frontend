export interface SchoolSupervisor {
  id: number;
  user_id: number;
  employee_number: string | null;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  roles: string[];
  majors: { id: number; code: string; name: string }[];
  homeroom_class: { id: number; name: string; level: number } | null;
  created_at: string | null;
}

export interface SchoolSupervisorPayload {
  employee_number?: string;
  position?: string;
  major_ids?: number[];
  class_ids?: number[];
}
