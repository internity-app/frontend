import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Placement } from '@/types/School/Placements/placement';
import type { StudentPlacementFilters } from '@/types/Student/Placements/studentPlacement';

export const StudentPlacementService = {
  getPlacements: async (params?: StudentPlacementFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Placement>>>('v1/student/placements', { params });
    return response.data;
  },
};
