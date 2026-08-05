import { CompanyBranch } from "./company";

export interface Role {
  id: number;
  name: string;
  role_type?: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  password?: string;
  phone_number?: string;
  avatar: string | null;
  roles: Role[] | string[];
  permissions: string[];
  is_active?: boolean;
  position?: string;
  employee_number?: string;
  company_branches?: CompanyBranch[];
  company_id?: number | null;
  company?: Record<string, unknown> | null;
  profile?: Record<string, unknown>;
  signature?: Record<string, unknown>;
  company_supervisor?: Record<string, unknown> | null;
  company_supervisor_id?: number | null;
  school_supervisor?: Record<string, unknown> | null;
  signature_file_id?: number | null;
  created_at?: string;
  student?: Record<string, unknown> | null;
  guardian?: Record<string, unknown> | null;
  user?: User;
}

export interface RoleAdmin {
  id: number;
  name: string;
  role_type?: string;
  description?: string;
  users_count: number;
  permissions_count: number;
  permissions?: { id: number; code: string; action?: string }[];
}

export interface PermissionItem {
  id: number;
  code: string;
  name?: string;
  action?: string;
  resource?: Record<string, unknown>;
  group?: string;
  group_label?: string;
  module?: string;
  module_name?: string;
  resource_code?: string;
  resource_name?: string;
}

export interface PermissionAction {
  id: number;
  code: string;
  action: string;
}

export interface PermissionModule {
  resource: string;
  label: string;
  actions: PermissionAction[];
}

export interface PermissionGroup {
  group: string;
  label: string;
  modules: PermissionModule[];
}
