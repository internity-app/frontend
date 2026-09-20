import { api } from "@/lib/api";
import { InternshipPlacement, PaginatedMeta, QueryParams } from "@/types";
import { PlacementInput } from "@/schemas/school/placementSchema";

export const allocationsService = {
  getAllocations: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/company/allocations", { params });
  },
  updateAllocation: async (id: number | string, data: Partial<PlacementInput>) => {
    return await api.put<InternshipPlacement>(`/v1/company/allocations/${id}`, data);
  },
};

