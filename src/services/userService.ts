import { api } from "@/lib/api";
import { User, Role, RoleAdmin, PaginatedMeta, PermissionItem } from "@/types";

export const userService = {
  // System Users (admin-side)
  getUsers: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/system/users", { params });
  },

  getUserById: async (id: number | string) => {
    return await api.get<User>(`/v1/system/users/${id}`);
  },

  createUser: async (data: Record<string, unknown>) => {
    return await api.post<{ data: User }>("/v1/system/users", data);
  },

  updateUser: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/system/users/${id}`, data);
  },

  // Profile Management (self)
  updateProfile: async (data: Record<string, unknown>) => {
    return await api.put("/v1/auth/profile", data);
  },

  changePassword: async (data: Record<string, unknown>) => {
    return await api.post("/v1/auth/change-password", data);
  },

  deleteUser: async (id: number | string) => {
    return await api.delete(`/v1/system/users/${id}`);
  },

  // RBAC Roles & Permissions
  getRoles: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: RoleAdmin[]; meta?: PaginatedMeta }>("/v1/system/roles", { params });
  },

  getRoleById: async (id: number | string) => {
    return await api.get<{ data: RoleAdmin }>(`/v1/system/roles/${id}`);
  },

  getAssignableRoles: async () => {
    return await api.get<{ data: Role[] }>("/v1/system/assignable-roles");
  },

  createRole: async (data: Record<string, unknown>) => {
    return await api.post("/v1/system/roles", data);
  },

  updateRole: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/system/roles/${id}/permissions`, data);
  },

  deleteRole: async (id: number | string) => {
    return await api.delete(`/v1/system/roles/${id}`);
  },

  getPermissions: async () => {
    return await api.get<{ data: PermissionItem[] }>("/v1/system/permissions");
  },

  getRolePermissions: async (id: number | string) => {
    return await api.get<{ data: number[] }>(`/v1/system/roles/${id}/permissions`);
  },
};
