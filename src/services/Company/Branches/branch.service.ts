import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Branch, BranchFilters, BranchPayload, UpdateBranchPayload } from '@/types/Company/Branches/branch';

export const BranchService = {
  getBranches: async (params?: BranchFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Branch>>>('v1/company/branches', { params });
    return response.data;
  },

  getBranchById: async (id: number) => {
    const response = await api.get<ApiResponse<Branch>>(`v1/company/branches/${id}`);
    return response.data;
  },

  createBranch: async (payload: BranchPayload) => {
    const response = await api.post<ApiResponse<Branch>>('v1/company/branches', payload);
    return response.data;
  },

  updateBranch: async (id: number, payload: UpdateBranchPayload) => {
    const response = await api.put<ApiResponse<Branch>>(`v1/company/branches/${id}`, payload);
    return response.data;
  },

  deleteBranch: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/branches/${id}`);
    return response.data;
  },
};
