import { api } from "@/lib/api";
import { User, QueryParams, PaginatedMeta } from "@/types";
import { UserAccountInput } from "@/schemas/system/userSchema";

export const usersService = {
  getUsers: async (params?: QueryParams) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/system/users", { params });
  },

  getUserById: async (id: number | string) => {
    return await api.get<User>(`/v1/system/users/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createUser: async (data: UserAccountInput) => {
    return await api.post<User>("/v1/system/users", data);
  },

  updateUser: async (id: number | string, data: Partial<UserAccountInput>) => {
    return await api.put<User>(`/v1/system/users/${id}`, data);
  },

  deleteUser: async (id: number | string) => {
    return await api.delete<void>(`/v1/system/users/${id}`);
  },
};
