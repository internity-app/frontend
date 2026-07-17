export interface Role {
  id: number;
  name: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  phone_number?: string;
  avatar: string | null;
  roles: Role[];
  permissions: string[];
  profile?: any;
}

// RBAC Module Type Definitions
export interface RoleAdmin {
  id: number;
  name: string;
  role_type?: string;
  description?: string;
  users_count: number;
  permissions_count: number;
  permissions?: any[];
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