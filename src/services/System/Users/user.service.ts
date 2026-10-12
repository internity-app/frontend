import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  User,
  SuspendUserPayload,
  StoreUserPayload,
  UpdateUserPayload, 
  UserFilters, 
  UserFilterOptions, 
  UserFormOptions 
} from '@/types/System/Users/user';

export const UserService = {
  async getUsers(filters?: UserFilters): Promise<ApiResponse<ApiPaginationResponse<User>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<User>>>('/v1/system/users', { params: filters });
    return response.data;
  },

  async getUserDetail(id: number | string): Promise<ApiResponse<User>> {
    const response = await api.get<ApiResponse<User>>(`/v1/system/users/${id}`);
    return response.data;
  },

  async createUser(payload: StoreUserPayload): Promise<ApiResponse<User>> {
    const response = await api.post<ApiResponse<User>>('/v1/system/users', payload);
    return response.data;
  },

  async updateUser(id: number | string, payload: UpdateUserPayload): Promise<ApiResponse<User>> {
    const response = await api.put<ApiResponse<User>>(`/v1/system/users/${id}`, payload);
    return response.data;
  },

  async deleteUser(id: number | string): Promise<ApiResponse<void>> {
    const response = await api.delete<ApiResponse<void>>(`/v1/system/users/${id}`);
    return response.data;
  },

  async suspendUser(id: number | string, payload: SuspendUserPayload): Promise<ApiResponse<User>> {
    const response = await api.post<ApiResponse<User>>(`/v1/system/users/${id}/suspend`, payload);
    return response.data;
  },

  async unsuspendUser(id: number | string): Promise<ApiResponse<User>> {
    const response = await api.post<ApiResponse<User>>(`/v1/system/users/${id}/unsuspend`);
    return response.data;
  },

  async getFilterOptions(): Promise<ApiResponse<UserFilterOptions>> {
    const response = await api.get<ApiResponse<UserFilterOptions>>('/v1/system/users/filter-options');
    return response.data;
  },

  async getFormOptions(): Promise<ApiResponse<UserFormOptions>> {
    const response = await api.get<ApiResponse<UserFormOptions>>('/v1/system/users/form-options');
    return response.data;
  }
};
