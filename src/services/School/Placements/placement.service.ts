import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type { Placement, PlacementBulkPayload, PlacementFilters, PlacementPayload, FormOptions, FormOptionsParams, FilterOptions, FilterOptionsParams,BatchFinalizePlacementResult, PlacementExportParams, RecommendedCompany } from '@/types/School/Placements/placement';

export const PlacementService = {
  getPlacements: async (params?: PlacementFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Placement>>>('v1/school/placements', { params });
    return response.data;
  },

  getPlacementById: async (id: number) => {
    const response = await api.get<ApiResponse<Placement>>(`v1/school/placements/${id}`);
    return response.data;
  },

  createPlacement: async (payload: PlacementPayload) => {
    const response = await api.post<ApiResponse<Placement>>('v1/school/placements', payload);
    return response.data;
  },

  createBulkPlacements: async (payload: PlacementBulkPayload) => {
    const response = await api.post<ApiResponse<Placement[]>>('v1/school/placements/bulk', payload);
    return response.data;
  },

  updatePlacement: async (id: number, payload: Partial<PlacementPayload>) => {
    const response = await api.put<ApiResponse<Placement>>(`v1/school/placements/${id}`, payload);
    return response.data;
  },

  deletePlacement: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/placements/${id}`);
    return response.data;
  },

  finalizePlacement: async (id: number) => {
    const response = await api.post<ApiResponse<Placement>>(`v1/school/placements/${id}/finalize`);
    return response.data;
  },

  batchFinalizePlacements: async (placementIds: number[], excludeIds: number[] = []) => {
    const response = await api.post<ApiResponse<BatchFinalizePlacementResult>>('v1/school/placements/batch-finalize', {
      placement_ids: placementIds,
      exclude_placement_ids: excludeIds
    });
    return response.data;
  },

  getFormOptions: async (params?: FormOptionsParams) => {
    const response = await api.get<ApiResponse<FormOptions>>('v1/school/placements/form-options', { params });
    return response.data;
  },

  getFilterOptions: async (params?: FilterOptionsParams) => {
    const response = await api.get<ApiResponse<FilterOptions>>('v1/school/placements/filter-options', { params });
    return response.data;
  },

  exportPlacements: async (params: PlacementExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/placements/export', { params });
    return response.data;
  },

  getRecommendedCompanies: async (majorId: number) => {
    const response = await api.get<ApiResponse<RecommendedCompany[]>>('v1/school/placements/recommended-companies', {
      params: { major_id: majorId }
    });
    return response.data;
  }
};
