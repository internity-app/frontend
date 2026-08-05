import { api } from "@/lib/api";
import { User, Role, RoleAdmin, PaginatedMeta } from "@/types";

export const userService = {
  // System Users (admin-side)
  getUsers: async (params?: Record<string, any>) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/system/users", { params });
  },

  getUserById: async (id: number | string) => {
    return await api.get<{ data: User }>(`/v1/system/users/${id}`);
  },

  createUser: async (data: Record<string, any>) => {
    return await api.post("/v1/system/users", data);
  },

  updateUser: async (id: number | string, data: Record<string, any>) => {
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
  getRoles: async (params?: Record<string, any>) => {
    return await api.get<{ data: Role[]; meta?: PaginatedMeta }>("/v1/system/roles", { params });
  },

  getRoleById: async (id: number | string) => {
    return await api.get<{ data: RoleAdmin }>(`/v1/system/roles/${id}`);
  },

  getAssignableRoles: async () => {
    return await api.get("/v1/system/assignable-roles");
  },

  createRole: async (data: Record<string, any>) => {
    return await api.post("/v1/system/roles", data);
  },

  updateRole: async (id: number | string, data: Record<string, any>) => {
    try {
      return await api.post(`/v1/system/roles/${id}/permissions`, data);
    } catch {
      return await api.put(`/v1/system/roles/${id}/permissions`, data);
    }
  },

  deleteRole: async (id: number | string) => {
    return await api.delete(`/v1/system/roles/${id}`);
  },

  getPermissions: async () => {
    return await api.get<{ data: any[] }>("/v1/system/permissions");
  },

  getRolePermissions: async (id: number | string) => {
    return await api.get<{ data: number[] }>(`/v1/system/roles/${id}/permissions`);
  },
};
