import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  ProvisionCompanyPayload,
  ProvisionedCompany,
  ProvisionedSchool,
  ProvisionSchoolPayload,
} from '@/types/Platform/TenantProvisioning/tenantProvisioning';

export const TenantProvisioningService = {
  provisionSchool: async (payload: ProvisionSchoolPayload) => {
    const response = await api.post<ApiResponse<ProvisionedSchool>>('v1/platform/schools/provision', payload);
    return response.data;
  },

  provisionCompany: async (payload: ProvisionCompanyPayload) => {
    const response = await api.post<ApiResponse<ProvisionedCompany>>('v1/platform/companies/provision', payload);
    return response.data;
  },
};
