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

export interface PermissionPayload {
  // Read-only module
  permission_ids?: number[];
}