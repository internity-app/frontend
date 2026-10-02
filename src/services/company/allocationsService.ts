import { api } from "@/lib/api";
import { InternshipPlacement, PaginatedMeta, QueryParams } from "@/types";
import { PlacementInput } from "@/schemas/school/placementSchema";

export const allocationsService = {
  getCompanyAllocations: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPlacement[]; meta?: PaginatedMeta }>("/v1/company/allocations", { params });
  },
  getCompanyAllocationById: async (id: number | string) => {
    return await api.get<InternshipPlacement>(`/v1/company/allocations/${id}`);
  },
  updateCompanyAllocation: async (id: number | string, data: Partial<PlacementInput>) => {
    return await api.put<InternshipPlacement>(`/v1/company/allocations/${id}`, data);
  },
  patchCompanyAllocation: async (id: number | string, data: Partial<PlacementInput>) => {
    return await api.patch<InternshipPlacement>(`/v1/company/allocations/${id}`, data);
  },
};
