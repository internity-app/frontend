import { api } from "@/lib/api";
import { User, Role, RoleAdmin, PaginatedMeta, PermissionItem, UserPayload, UpdateProfilePayload, ChangePasswordPayload, CreateRolePayload, UpdateRolePayload, QueryParams } from "@/types";

export const userService = {
  // System Users (admin-side)
  getUsers: async (params?: QueryParams) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/system/users", { params });
  },

  getUserById: async (id: number | string) => {
    return await api.get<User>(`/v1/system/users/${id}`);
  },

  createUser: async (data: UserPayload) => {
    return await api.post<{ data: User }>("/v1/system/users", data);
  },

  updateUser: async (id: number | string, data: UserPayload) => {
    return await api.put<{ data: User }>(`/v1/system/users/${id}`, data);
  },

  // Profile Management (self)
  updateProfile: async (data: UpdateProfilePayload | FormData) => {
    if (data instanceof FormData) {
      data.append("_method", "PUT");
      return await api.post("/v1/auth/profile", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return await api.put("/v1/auth/profile", data);
  },

  changePassword: async (data: ChangePasswordPayload) => {
    return await api.post("/v1/auth/change-password", data);
  },

  deleteUser: async (id: number | string) => {
    return await api.delete(`/v1/system/users/${id}`);
  },

  // RBAC Roles & Permissions
  getRoles: async () => {
    return await api.get<{ data: RoleAdmin[] }>("/v1/system/roles");
  },

  getRoleById: async (id: number | string) => {
    return await api.get<{ data: RoleAdmin }>(`/v1/system/roles/${id}`);
  },

  getAssignableRoles: async () => {
    return await api.get<{ data: Role[] }>("/v1/system/assignable-roles");
  },

  createRole: async (data: CreateRolePayload) => {
    return await api.post<{ data: RoleAdmin }>("/v1/system/roles", data);
  },

  updateRole: async (id: number | string, data: UpdateRolePayload) => {
    return await api.put<{ data: RoleAdmin }>(`/v1/system/roles/${id}/permissions`, data);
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
