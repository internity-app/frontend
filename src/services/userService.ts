import { api } from "@/lib/api";
import { User, Role, PaginatedMeta } from "@/types";

export const userService = {
  getUsers: async (params?: Record<string, any>) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/users", { params });
  },

  getUserById: async (id: number | string) => {
    return await api.get<{ data: User }>(`/v1/users/${id}`);
  },

  createUser: async (data: Record<string, any>) => {
    return await api.post("/v1/users", data);
  },

  updateUser: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/users/${id}`, data);
  },

  deleteUser: async (id: number | string) => {
    return await api.delete(`/v1/users/${id}`);
  },

  // RBAC Roles & Permissions
  getRoles: async (params?: Record<string, any>) => {
    return await api.get<{ data: Role[]; meta?: PaginatedMeta }>("/v1/rbac/roles", { params });
  },

  createRole: async (data: Record<string, any>) => {
    return await api.post("/v1/rbac/roles", data);
  },

  updateRole: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/rbac/roles/${id}`, data);
  },

  deleteRole: async (id: number | string) => {
    return await api.delete(`/v1/rbac/roles/${id}`);
  },

  getPermissions: async () => {
    return await api.get<{ data: any[] }>("/v1/rbac/permissions");
  },
};
