import api from '@/lib/plugins/axios';
import type { ApiPaginationResponse, ApiResponse } from '@/types/api';
import type {
  PlatformCompany,
  PlatformSchool,
  PlatformTenantFilters,
  ProvisionCompanyPayload,
  ProvisionedCompany,
  ProvisionedSchool,
  ProvisionSchoolPayload,
  UpdatePlatformCompanyPayload,
  UpdatePlatformSchoolPayload,
} from '@/types/Platform/TenantProvisioning/tenantProvisioning';

export const TenantProvisioningService = {
  getSchools: async (params?: PlatformTenantFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<PlatformSchool>>>('v1/platform/schools', { params });
    return response.data;
  },

  getSchoolById: async (id: number) => {
    const response = await api.get<ApiResponse<PlatformSchool>>(`v1/platform/schools/${id}`);
    return response.data;
  },

  provisionSchool: async (payload: ProvisionSchoolPayload, idempotencyKey: string) => {
    const response = await api.post<ApiResponse<ProvisionedSchool>>('v1/platform/schools/provision', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },

  updateSchool: async (id: number, payload: UpdatePlatformSchoolPayload) => {
    const response = await api.put<ApiResponse<PlatformSchool>>(`v1/platform/schools/${id}`, payload);
    return response.data;
  },

  deleteSchool: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/platform/schools/${id}`);
    return response.data;
  },

  getCompanies: async (params?: PlatformTenantFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<PlatformCompany>>>('v1/platform/companies', { params });
    return response.data;
  },

  getCompanyById: async (id: number) => {
    const response = await api.get<ApiResponse<PlatformCompany>>(`v1/platform/companies/${id}`);
    return response.data;
  },

  provisionCompany: async (payload: ProvisionCompanyPayload, idempotencyKey: string) => {
    const response = await api.post<ApiResponse<ProvisionedCompany>>('v1/platform/companies/provision', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },

  updateCompany: async (id: number, payload: UpdatePlatformCompanyPayload) => {
    const response = await api.put<ApiResponse<PlatformCompany>>(`v1/platform/companies/${id}`, payload);
    return response.data;
  },

  deleteCompany: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/platform/companies/${id}`);
    return response.data;
  },
};
