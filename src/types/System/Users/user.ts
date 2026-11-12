import type { Role } from '@/types/System/Roles/role';

export interface UserProfile {
  type: string;
  nis?: string;
  nip?: string;
  class_id?: number | null;
  major_id?: number | null;
  head_of_major_ids?: number[];
  guardian_id?: number | null;
  company_id?: number;
  company_branch_ids?: number[];
  position?: string | null;
  class_name?: string | null;
  major_name?: string | null;
  company_name?: string | null;
  guardian_name?: string;
  relationship?: string | null;
  address?: string | null;
  status?: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  avatar: string | null;
  is_active: boolean;
  is_suspended: boolean;
  suspended_at: string | null;
  suspension_reason: string | null;
  must_change_password: boolean;
  role_type: string | null;
  locale: string;
  roles: string[];
  role_ids: number[];
  last_login_at: string | null;
  created_at: string;
  profile?: UserProfile;
}

export interface UserRoleOption {
  id: number;
  name: string;
  role_type: string;
}

export interface SuspendUserPayload {
  reason: string;
}

export interface BulkAssignRolesPayload {
  user_ids: number[];
  role_ids: number[];
}

export interface BulkSuspendUsersPayload extends SuspendUserPayload {
  user_ids: number[];
}

export interface BulkUnsuspendUsersPayload {
  user_ids: number[];
}

export interface UserFilters {
  search?: string;
  role_id?: number | string | 'all';
  role_type?: string | 'all';
  school_id?: number | string;
  company_id?: number | string;
  page?: number;
  per_page?: number;
}

export interface StoreUserPayload {
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  password?: string;
  role_ids: number[];

  nis?: string | null;
  nip?: string | null;
  class_id?: number | null;
  major_id?: number | null;
  company_id?: number | null;
  company_branch_ids?: number[];
  position?: string | null;
}

export interface UpdateUserPayload extends Partial<StoreUserPayload> {}

export interface UserFilterOptions {
  roles: Role[];
  role_types: { value: string; label: string }[];
}

export interface UserFormOptions {
  roles: Role[];
  classes: { id: number; major_id: number; name: string; level: string }[];
  majors: { id: number; code: string; name: string }[];
  companies: { id: number; name: string }[];
}
