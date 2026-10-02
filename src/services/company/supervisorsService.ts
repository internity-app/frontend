import { api } from "@/lib/api";
import { CompanySupervisor, QueryParams, PaginatedResponse } from "@/types";
import { CompanyStaffInput } from "@/schemas/company/companySchema";

export const supervisorsService = {
  getCompanyStaffs: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<CompanySupervisor>>("/v1/company/supervisors", { params });
  },
  getCompanyStaffById: async (id: number | string) => {
    return await api.get<CompanySupervisor>(`/v1/company/supervisors/${id}`);
  },
  createCompanyStaff: async (data: CompanyStaffInput) => {
    return await api.post<CompanySupervisor>("/v1/company/supervisors", data);
  },
  updateCompanyStaff: async (id: number | string, data: Partial<CompanyStaffInput>) => {
    return await api.put<CompanySupervisor>(`/v1/company/supervisors/${id}`, data);
  },
  deleteCompanyStaff: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/supervisors/${id}`);
  }
};
