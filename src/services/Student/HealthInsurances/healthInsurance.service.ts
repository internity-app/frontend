import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  HealthInsurance,
  HealthInsuranceFilters,
  HealthInsurancePayload,
  UpdateHealthInsurancePayload,
} from '@/types/Student/HealthInsurances/healthInsurance';

export const StudentHealthInsuranceService = {
  getHealthInsurances: async (params?: HealthInsuranceFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<HealthInsurance>>>('v1/student/health-insurances', { params });
    return response.data;
  },

  getHealthInsuranceById: async (id: number) => {
    const response = await api.get<ApiResponse<HealthInsurance>>(`v1/student/health-insurances/${id}`);
    return response.data;
  },

  createHealthInsurance: async (payload: HealthInsurancePayload) => {
    const response = await api.post<ApiResponse<HealthInsurance>>('v1/student/health-insurances', payload);
    return response.data;
  },

  updateHealthInsurance: async (id: number, payload: UpdateHealthInsurancePayload) => {
    const response = await api.put<ApiResponse<HealthInsurance>>(`v1/student/health-insurances/${id}`, payload);
    return response.data;
  },

  deleteHealthInsurance: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/student/health-insurances/${id}`);
    return response.data;
  },
};
