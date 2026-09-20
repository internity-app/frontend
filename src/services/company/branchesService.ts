import { api } from "@/lib/api";
import { QueryParams, CompanyBranch, PaginatedResponse } from "@/types";
import { CompanyBranchInput } from "@/schemas/company/companySchema";

export const branchesService = {
  getBranches: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<CompanyBranch>>("/v1/company/branches", { params });
  },
  getBranchById: async (id: number | string) => {
    return await api.get<CompanyBranch>(`/v1/company/branches/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createBranch: async (data: CompanyBranchInput) => {
    return await api.post<CompanyBranch>("/v1/company/branches", data);
  },
  updateBranch: async (id: number | string, data: Partial<CompanyBranchInput>) => {
    return await api.put<CompanyBranch>(`/v1/company/branches/${id}`, data);
  },
  deleteBranch: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/branches/${id}`);
  }
};
