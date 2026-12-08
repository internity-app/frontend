export type RoleType = 'student' | 'school' | 'company' | 'guardian';

export interface RoleSchoolSummary {
  id: number;
  name: string;
}

export interface PlatformSchoolOption {
  id: number;
  name: string;
  npsn: string | null;
}

export interface Role {
  id: number;
  name: string;
  role_type: RoleType | 'admin';
  school_id: number | null;
  school?: RoleSchoolSummary | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreRolePayload {
  name: string;
  role_type: RoleType;
  school_id?: number | null;
  description?: string;
}

export interface SyncPermissionsPayload {
  permission_ids: number[];
}

export interface PermissionResponse {
  id: number;
  action: string;
  code: string;
  name: string;
}

export interface ResourceResponse {
  id: number;
  code: string;
  name: string;
  description: string | null;
  supported_actions: string[];
  permissions: PermissionResponse[];
}

export interface ModuleResponse {
  id: number;
  code: string;
  name: string;
  description: string | null;
  resources: ResourceResponse[];
}
