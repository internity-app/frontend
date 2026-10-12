import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  Allocation,
  AllocationFilters,
  AllocationFilterOptions,
  AllocationFilterOptionsParams,
  AllocationFormOptions,
  AllocationPayload,
} from '@/types/Company/Allocations/allocation';

export const AllocationService = {
  // MentorAllocationController::index memakai PlacementResource::collection(...)->response()->getData(true),
  // sehingga `data` sudah berbentuk paginasi lengkap (data, links, meta).
  getAllocations: async (params?: AllocationFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Allocation>>>('v1/company/allocations', { params });
    return response.data;
  },

  getAllocationById: async (id: number) => {
    const response = await api.get<ApiResponse<Allocation>>(`v1/company/allocations/${id}`);
    return response.data;
  },

  updateAllocation: async (id: number, payload: AllocationPayload) => {
    const response = await api.put<ApiResponse<Allocation>>(`v1/company/allocations/${id}`, payload);
    return response.data;
  },

  getFilterOptions: async (params?: AllocationFilterOptionsParams) => {
    const response = await api.get<ApiResponse<AllocationFilterOptions>>('v1/company/allocations/filter-options', { params });
    return response.data;
  },

  getFormOptions: async (companyBranchId?: number) => {
    const response = await api.get<ApiResponse<AllocationFormOptions>>('v1/company/allocations/form-options', {
      params: companyBranchId ? { company_branch_id: companyBranchId } : undefined,
    });
    return response.data;
  },
};
