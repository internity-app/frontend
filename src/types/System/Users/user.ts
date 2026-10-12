import type { Role } from '@/types/System/Roles/role';

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  avatar_url: string | null;
  is_active?: boolean;
  is_suspended?: boolean;
  suspended_at?: string | null;
  suspension_reason?: string | null;
  roles?: string[] | Role[];
  role_type?: string | null;
  role_ids?: number[];
  created_at: string;
  updated_at: string;
  profile?: {
    type: string;
    nis?: string;
    nip?: string;
    class_id?: number;
    major_id?: number;
    head_of_major_id?: number | null;
    guardian_id?: number;
    company_id?: number;
    company_branch_ids?: number[];
    position?: string;
    class_name?: string;
    major_name?: string;
    company_name?: string;
    guardian_name?: string;
    relationship?: string;
    address?: string;
    status?: string;
  };
}

export interface SuspendUserPayload {
  reason: string;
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
