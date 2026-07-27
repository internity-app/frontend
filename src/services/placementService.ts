import { api } from "@/lib/api";
import { InternshipPlacement, PaginatedMeta } from "@/types";

export const placementService = {
  getPlacements: async (params?: Record<string, any>) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/placements", { params });
  },

  getPlacementById: async (id: number | string) => {
    return await api.get<{ data: InternshipPlacement }>(`/v1/placements/${id}`);
  },

  createPlacement: async (data: Partial<InternshipPlacement>) => {
    return await api.post("/v1/placements", data);
  },

  updatePlacement: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/placements/${id}`, data);
  },

  finalizeGraduation: async (id: number | string) => {
    return await api.post(`/v1/graduation/finalize/${id}`);
  },

  getPlacementsReport: async (params?: Record<string, any>) => {
    return await api.get("/v1/reports/placements", { params, responseType: "blob" });
  },

  deletePlacement: async (id: number | string) => {
    return await api.delete(`/v1/placements/${id}`);
  },

  // Allocations & Mentor Assignment
  getAllocations: async (params?: Record<string, any>) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/company/allocations", { params });
  },

  updateAllocation: async (id: number | string, data: { mentor_id?: number; branch_id?: number }) => {
    return await api.put(`/v1/company/allocations/${id}`, data);
  },

  // Graduation / Status Review
  getGraduations: async (params?: Record<string, any>) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/graduation", { params });
  },

  updateGraduationStatus: async (id: number | string, data: { status: string; notes?: string }) => {
    return await api.put(`/v1/graduation/${id}`, data);
  },
};
