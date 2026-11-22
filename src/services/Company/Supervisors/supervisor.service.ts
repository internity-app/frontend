import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Supervisor, SupervisorFilters, SupervisorPayload, UpdateSupervisorPayload } from '@/types/Company/Supervisors/supervisor';

export const SupervisorService = {
  getSupervisors: async (params?: SupervisorFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Supervisor>>>('v1/company/supervisors', { params });
    return response.data;
  },

  getSupervisorById: async (id: number) => {
    const response = await api.get<ApiResponse<Supervisor>>(`v1/company/supervisors/${id}`);
    return response.data;
  },

  createSupervisor: async (payload: SupervisorPayload) => {
    const response = await api.post<ApiResponse<Supervisor>>('v1/company/supervisors', payload);
    return response.data;
  },

  updateSupervisor: async (id: number, payload: UpdateSupervisorPayload) => {
    const response = await api.put<ApiResponse<Supervisor>>(`v1/company/supervisors/${id}`, payload);
    return response.data;
  },

  deleteSupervisor: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/supervisors/${id}`);
    return response.data;
  },
};
