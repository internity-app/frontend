import { api } from "@/lib/api";
import { InternshipPlacement, PaginatedMeta, UpdateAllocationPayload, QueryParams, StorePlacementPayload, UpdatePlacementPayload } from "@/types";

export const placementService = {
  // School Placements (school-side management)
  getPlacements: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/school/placements", { params });
  },

  getPlacementById: async (id: number | string) => {
    return await api.get<InternshipPlacement>(`/v1/school/placements/${id}`);
  },

  createPlacement: async (data: StorePlacementPayload) => {
    return await api.post("/v1/school/placements", data);
  },

  updatePlacement: async (id: number | string, data: UpdatePlacementPayload) => {
    return await api.put(`/v1/school/placements/${id}`, data);
  },

  deletePlacement: async (id: number | string) => {
    return await api.delete(`/v1/school/placements/${id}`);
  },

  // Allocations & Mentor Assignment (company-side)
  getAllocations: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/company/allocations", { params });
  },

  updateAllocation: async (id: number | string, data: UpdateAllocationPayload) => {
    return await api.put(`/v1/company/allocations/${id}`, data);
  },

  // Graduation / Status Review
  getGraduations: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/school/placements", { params });
  },

  updateGraduationStatus: async (id: number | string, data: { status: string; notes?: string }) => {
    return await api.put(`/v1/school/placements/${id}`, data);
  },

  finalizeGraduation: async (id: number | string) => {
    return await api.post(`/v1/school/placements/${id}/finalize`);
  },

  // Reports
  exportPlacementsReport: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/reports/placements/export", { params });
  },
  getPlacementsReport: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/school/reports/placements/export", { params });
  },
};
