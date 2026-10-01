import { api } from "@/lib/api";
import { Role, RoleAdmin } from "@/types";
import { PermissionCatalogModule } from "@/types/system/permission";
import { RbacRoleInput } from "@/schemas/system/userSchema";

export const rolesPermissionsService = {
  getRoles: async () => {
    return await api.get<{ data: RoleAdmin[] }>("/v1/system/roles");
  },

  getAssignableRoles: async () => {
    return await api.get<{ data: Role[] }>("/v1/system/assignable-roles");
  },

  createRole: async (data: RbacRoleInput) => {
    return await api.post<RoleAdmin>("/v1/system/roles", data);
  },

  updateRole: async (id: number | string, data: Partial<RbacRoleInput>) => {
    return await api.put<RoleAdmin>(`/v1/system/roles/${id}/permissions`, data);
  },

  deleteRole: async (id: number | string) => {
    return await api.delete<void>(`/v1/system/roles/${id}`);
  },

  getPermissions: async () => {
    return await api.get<{ data: PermissionCatalogModule[] }>("/v1/system/permissions");
  },

  getRolePermissions: async (id: number | string) => {
    return await api.get<{ data: number[] }>(`/v1/system/roles/${id}/permissions`);
  },
};
