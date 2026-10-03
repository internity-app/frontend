import { api } from "@/lib/api";
import { PaginatedResponse, QueryParams, InternshipPlacement, Company, ImportBatchItem, ApiEnvelope } from "@/types";
import { PlacementInput } from "@/schemas/school/placementSchema";

export const placementsService = {
  getPlacements: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<InternshipPlacement>>("/v1/school/placements", { params });
  },

  getPlacementById: async (id: number | string) => {
    return await api.get<InternshipPlacement>(`/v1/school/placements/${id}`);
  },

  createPlacement: async (data: PlacementInput) => {
    return await api.post<InternshipPlacement>("/v1/school/placements", data);
  },

  updatePlacement: async (id: number | string, data: Partial<PlacementInput>) => {
    return await api.put<InternshipPlacement>(`/v1/school/placements/${id}`, data);
  },

  deletePlacement: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/placements/${id}`);
  },

  importPlacements: async (file: File, schoolId?: string | number) => {
    const formData = new FormData();
    formData.append("file", file);
    if (schoolId) {
      formData.append("school_id", String(schoolId));
    }
    return await api.post<ImportBatchItem>("/v1/school/placements/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  
  getRecommendedCompanies: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Company>>("/v1/school/placements/recommended-companies", { params });
  },

  downloadImportTemplate: async () => {
    return await api.get<Blob>("/v1/school/placements/import-template", { responseType: "blob" });
  },

  finalizeGraduation: async (id: number | string) => {
    return await api.post<InternshipPlacement>(`/v1/school/placements/${id}/finalize`);
  },

  batchFinalizeGraduation: async (data: { placement_ids: (number | string)[]; exclude_placement_ids?: (number | string)[] }) => {
    return await api.post<ApiEnvelope>("/v1/school/placements/batch-finalize", data);
  },

};
