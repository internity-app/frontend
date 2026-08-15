export interface Role {
  id: number;
  name: string;
  role_type?: string;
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

export interface ModuleItem {
  id: number;
  code: string;
  name: string;
}

export interface ResourceItem {
  id: number;
  code: string;
  name: string;
  module?: ModuleItem | null;
}

export interface PermissionItem {
  id: number;
  code: string;
  action?: string;
  resource?: ResourceItem | null;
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

export interface CreateRolePayload {
  name: string;
  role_type?: string;
  description?: string;
  permission_ids?: number[];
}

export interface UpdateRolePayload {
  permission_ids?: number[];
}

export interface AssignRolePayload {
  role_ids: number[];
  nip?: string;
}
