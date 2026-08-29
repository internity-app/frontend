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