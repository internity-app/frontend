import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { CompanyMou, CompanyMouFilters } from '@/types/Company/Mous/mou';

export const CompanyMouService = {
  getMous: async (filters: CompanyMouFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CompanyMou>>>('v1/company/mous', { params: filters });
    return response.data;
  },

  getMouById: async (id: number) => {
    const response = await api.get<ApiResponse<CompanyMou>>(`v1/company/mous/${id}`);
    return response.data;
  },
};
