import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { HealthInsurance } from '@/types/Student/HealthInsurances/healthInsurance';
import type { SchoolHealthInsuranceFilters } from '@/types/School/HealthInsurances/healthInsurance';

export const SchoolHealthInsuranceService = {
  getHealthInsurances: async (params?: SchoolHealthInsuranceFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<HealthInsurance>>>('v1/school/health-insurances', { params });
    return response.data;
  },
};
