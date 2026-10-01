export interface Role {
  id: number;
  name: string;
  role_type?: string;
  description?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}

export interface RoleAdmin {
  id: number;
  name: string;
  role_type?: string;
  description?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
  permissions: { id: number; code: string; action: string; name: string }[];
}

export interface RoleAdminDetail extends RoleAdmin {
  permission_ids: number[];
}

export interface RolePayload {
  name?: string;
  role_type?: string;
  description?: string;
  permission_ids?: number[];
  role_ids?: number[];
  nip?: string;
}
export type AssignRolePayload = RolePayload;
export type CreateRolePayload = RolePayload;
export type UpdateRolePayload = RolePayload;
