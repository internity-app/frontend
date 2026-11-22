import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AddPlacementAttendanceLocationPayload,
  Allocation,
  AllocationFilters,
  AllocationFilterOptions,
  AllocationFilterOptionsParams,
  AllocationFormOptions,
  AllocationFormOptionsParams,
  AllocationPayload,
  PlacementAttendanceLocation,
} from '@/types/Company/Allocations/allocation';

export const AllocationService = {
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

  getFormOptions: async (companyBranchId?: number, companyId?: number) => {
    const params: AllocationFormOptionsParams = {};
    if (companyBranchId) params.company_branch_id = companyBranchId;
    if (companyId) params.company_id = companyId;
    const response = await api.get<ApiResponse<AllocationFormOptions>>('v1/company/allocations/form-options', {
      params: Object.keys(params).length > 0 ? params : undefined,
    });
    return response.data;
  },

  getAttendanceLocations: async (placementId: number) => {
    const response = await api.get<ApiResponse<PlacementAttendanceLocation[]>>(`v1/company/allocations/${placementId}/attendance-locations`);
    return response.data;
  },

  addAttendanceLocation: async (placementId: number, payload: AddPlacementAttendanceLocationPayload) => {
    const response = await api.post<ApiResponse<PlacementAttendanceLocation>>(`v1/company/allocations/${placementId}/attendance-locations`, payload);
    return response.data;
  },

  removeAttendanceLocation: async (placementId: number, locationId: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/allocations/${placementId}/attendance-locations/${locationId}`);
    return response.data;
  },
};
