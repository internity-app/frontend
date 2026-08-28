import { api } from "@/lib/api";
import { InternshipPlacement, PaginatedMeta, UpdateAllocationPayload, QueryParams, StorePlacementPayload, UpdatePlacementPayload, ExportResponse, Company, ImportBatchItem } from "@/types";

export const placementService = {
  getPlacements: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/school/placements", { params });
  },

  getPlacementById: async (id: number | string) => {
    return await api.get<{ data: InternshipPlacement }>(`/v1/school/placements/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createPlacement: async (data: StorePlacementPayload) => {
    return await api.post<{ data: InternshipPlacement }>("/v1/school/placements", data);
  },

  updatePlacement: async (id: number | string, data: UpdatePlacementPayload) => {
    return await api.put<{ data: InternshipPlacement }>(`/v1/school/placements/${id}`, data);
  },

  deletePlacement: async (id: number | string) => {
    return await api.delete(`/v1/school/placements/${id}`);
  },

  getRecommendedCompanies: async (params?: QueryParams) => {
    return await api.get<{ data: Company[]; meta?: PaginatedMeta }>("/v1/school/placements/recommended-companies", { params });
  },

  downloadImportTemplate: async () => {
    return await api.get<Blob>("/v1/school/placements/import-template", { responseType: "blob" });
  },

  importPlacements: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return await api.post<ImportBatchItem>("/v1/school/placements/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  exportDocumentations: async (params: { internship_placement_id?: number | string; class_id?: number | string }) => {
    return await api.get<ExportResponse>("/v1/school/reports/documentations/export", { params });
  },

  getAllocations: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/company/allocations", { params });
  },

  updateAllocation: async (id: number | string, data: UpdateAllocationPayload) => {
    return await api.put<{ data: InternshipPlacement }>(`/v1/company/allocations/${id}`, data);
  },

  getGraduations: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/school/placements", { params });
  },

  updateGraduationStatus: async (id: number | string, data: { status: string; notes?: string }) => {
    return await api.put<{ data: InternshipPlacement }>(`/v1/school/placements/${id}`, data);
  },

  finalizeGraduation: async (id: number | string) => {
    return await api.post<{ data: InternshipPlacement }>(`/v1/school/placements/${id}/finalize`);
  },

  exportPlacementsReport: async (params?: QueryParams) => {
    return await api.get<Blob>("/v1/school/reports/placements/export", { params, responseType: "blob" });
  },
  getPlacementsReport: async (params?: QueryParams) => {
    return await api.get<ExportResponse>("/v1/school/reports/placements/export", { params });
  },
};
