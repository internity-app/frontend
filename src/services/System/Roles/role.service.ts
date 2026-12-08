import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Role,
  StoreRolePayload,
  SyncPermissionsPayload,
  ModuleResponse,
  PlatformSchoolOption,
} from '@/types/System/Roles/role';

export const RoleService = {
  async getRoles(): Promise<ApiResponse<Role[]>> {
    const response = await api.get<ApiResponse<Role[]>>('/v1/system/roles');
    return response.data;
  },

  async createRole(payload: StoreRolePayload): Promise<ApiResponse<Role>> {
    const response = await api.post<ApiResponse<Role>>('/v1/system/roles', payload);
    return response.data;
  },

  async deleteRole(id: number | string): Promise<ApiResponse<void>> {
    const response = await api.delete<ApiResponse<void>>(`/v1/system/roles/${id}`);
    return response.data;
  },

  async getPermissionsCatalog(): Promise<ApiResponse<ModuleResponse[]>> {
    const response = await api.get<ApiResponse<ModuleResponse[]>>('/v1/system/permissions');
    return response.data;
  },

  async getRolePermissions(id: number | string): Promise<ApiResponse<number[]>> {
    const response = await api.get<ApiResponse<number[]>>(`/v1/system/roles/${id}/permissions`);
    return response.data;
  },

  async syncRolePermissions(id: number | string, payload: SyncPermissionsPayload): Promise<ApiResponse<void>> {
    const response = await api.put<ApiResponse<void>>(`/v1/system/roles/${id}/permissions`, payload);
    return response.data;
  },

  async getPlatformSchools(search?: string): Promise<ApiResponse<PlatformSchoolOption[]>> {
    const response = await api.get<ApiResponse<PlatformSchoolOption[]>>('/v1/platform/schools', {
      params: {
        search: search || undefined,
        limit: 20,
      },
    });
    return response.data;
  }
};
