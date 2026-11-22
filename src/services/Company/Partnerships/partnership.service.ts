import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Partnership, PartnershipFilters } from '@/types/Company/Partnerships/partnership';

export const PartnershipService = {
  getPartnerships: async (filters: PartnershipFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Partnership>>>('v1/company/partnerships', { params: filters });
    return response.data;
  },
};
