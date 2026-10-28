import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  ProvisionCompanyPayload,
  ProvisionedCompany,
  ProvisionedSchool,
  ProvisionSchoolPayload,
} from '@/types/Platform/TenantProvisioning/tenantProvisioning';

export const TenantProvisioningService = {
  /** Route provisioning dijaga middleware `idempotency` yang membaca header `X-Idempotency-Key`. */
  provisionSchool: async (payload: ProvisionSchoolPayload, idempotencyKey: string) => {
    const response = await api.post<ApiResponse<ProvisionedSchool>>('v1/platform/schools/provision', payload, {
      headers: { 'X-Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },

  provisionCompany: async (payload: ProvisionCompanyPayload, idempotencyKey: string) => {
    const response = await api.post<ApiResponse<ProvisionedCompany>>('v1/platform/companies/provision', payload, {
      headers: { 'X-Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },
};
