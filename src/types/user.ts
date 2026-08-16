import { CompanyBranch } from "./companyBranch";

export interface UserProfile {
  type?: string;
  nip?: string | null;
  class_id?: number | null;
  major_id?: number | null;
  class_name?: string | null;
  major_name?: string | null;
  company_id?: number | null;
  company_name?: string | null;
  company?: Record<string, unknown> | null;
  guardian?: Record<string, unknown> | null;
  guardian_id?: number | null;
  guardian_name?: string | null;
  nis?: string | null;
  status?: string | null;
  position?: string | null;
  relationship?: string | null;
  address?: string | null;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  password?: string;
  phone_number?: string | null;
  avatar: string | null;
  roles: string[];
  permissions: string[];
  is_active?: boolean;
  position?: string;
  employee_number?: string;
  company_branches?: CompanyBranch[];
  company_id?: number | null;
  company?: Record<string, unknown> | null;
  profile?: UserProfile | null;
  signature?: Record<string, unknown>;
  company_supervisor?: { company_id?: number | null; [key: string]: unknown } | null;
  company_supervisor_id?: number | null;
  school_supervisor?: Record<string, unknown> | null;
  signature_file_id?: number | null;
  created_at?: string;
  last_login_at?: string | null;
  student?: Record<string, unknown> | null;
  guardian?: Record<string, unknown> | null;
  user?: User;
}

export interface UserPayload {
  username?: string;
  full_name?: string;
  email?: string;
  password?: string;
  password_confirmation?: string;
  phone_number?: string | null;
  roles?: string[] | number[];
  role_ids?: number[];
  company_id?: number | null;
  company_branch_ids?: number[] | null;
  position?: string | null;
  is_active?: boolean;
  avatar?: string | null;
  nis?: string | null;
  nip?: string | null;
  class_id?: number | string | null;
  major_id?: number | string | null;
  guardian_id?: number | null;
  status?: string | null;
  relationship?: string | null;
  address?: string | null;
}
