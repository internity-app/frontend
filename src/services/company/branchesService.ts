import { api } from "@/lib/api";
import { QueryParams, CompanyBranch, PaginatedResponse } from "@/types";
import { CompanyBranchInput } from "@/schemas/company/companySchema";

export const branchesService = {
  getCompanyBranches: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<CompanyBranch>>("/v1/company/branches", { params });
  },
  getCompanyBranchById: async (id: number | string) => {
    return await api.get<CompanyBranch>(`/v1/company/branches/${id}`);
  },
  createCompanyBranch: async (data: CompanyBranchInput) => {
    return await api.post<CompanyBranch>("/v1/company/branches", data);
  },
  updateCompanyBranch: async (id: number | string, data: Partial<CompanyBranchInput>) => {
    return await api.put<CompanyBranch>(`/v1/company/branches/${id}`, data);
  },
  deleteCompanyBranch: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/branches/${id}`);
  }
};
