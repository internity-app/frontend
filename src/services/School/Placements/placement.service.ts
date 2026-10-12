import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/download';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type { Placement, PlacementFilters, PlacementPayload, FormOptions, FilterOptions, PlacementImportResult, BatchFinalizePlacementResult, PlacementExportParams, PlacementDocumentationExportParams, RecommendedCompany } from '@/types/School/Placements/placement';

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

  getFormOptions: async () => {
    const response = await api.get<ApiResponse<FormOptions>>('v1/school/placements/form-options');
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<FilterOptions>>('v1/school/placements/filter-options');
    return response.data;
  },

  importPlacements: async (file: File, schoolId: number) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('school_id', String(schoolId));
    const response = await api.post<ApiResponse<PlacementImportResult>>('v1/school/placements/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  // PlacementReportController::export -> 202 + ExportBatch (dilacak lewat jobTracker store)
  exportPlacements: async (params: PlacementExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/placements/export', { params });
    return response.data;
  },

  // PlacementReportController::exportDocumentations -> 202 + ExportBatch (ZIP)
  exportDocumentations: async (params: PlacementDocumentationExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/documentations/export', { params });
    return response.data;
  },

  // PlacementController::getRecommendedCompanies -> CompanyResource::collection (array biasa)
  getRecommendedCompanies: async (majorId: number) => {
    const response = await api.get<ApiResponse<RecommendedCompany[]>>('v1/school/placements/recommended-companies', {
      params: { major_id: majorId }
    });
    return response.data;
  },

  downloadImportTemplate: async (): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/school/placements/import-template', { responseType: 'blob' });
      return toDownloadedFile(response, 'Template_Import_Penempatan.xlsx');
    } catch (error) {
      return unwrapBlobError(error);
    }
  }
};
