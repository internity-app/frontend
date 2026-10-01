interface ModuleItem {
  id: number;
  code: string;
  name: string;
}

interface ResourceItem {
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

export interface PermissionCatalogModule {
  id: number;
  code: string;
  name: string;
  description: string | null;
  resources: PermissionCatalogResource[];
}

export interface PermissionCatalogResource {
  id: number;
  code: string;
  name: string;
  description: string | null;
  supported_actions: string[];
  permissions: PermissionCatalogEntry[];
}

export interface PermissionCatalogEntry {
  id: number;
  action: string;
  code: string;
  name: string;
}

interface PermissionAction {
  id: number;
  code: string;
  action: string;
}

interface PermissionModule {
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
