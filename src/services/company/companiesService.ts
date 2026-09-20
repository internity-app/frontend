import { api } from "@/lib/api";
import { Company, PaginatedResponse, QueryParams, CompanySupervisor } from "@/types";
import { CreateSchoolCompanyInput, UpdateSchoolCompanyInput } from "@/schemas/company/companySchema";

export const companiesService = {
  getSchoolCompanies: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Company>>("/v1/school/companies", { params });
  },
  getSchoolCompanyById: async (id: number | string) => {
    return await api.get<Company>(`/v1/school/companies/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createSchoolCompany: async (data: CreateSchoolCompanyInput) => {
    return await api.post<Company>("/v1/school/companies", data);
  },
  updateSchoolCompany: async (id: number | string, data: Partial<UpdateSchoolCompanyInput>) => {
    return await api.put<Company>(`/v1/school/companies/${id}`, data);
  },
  deleteSchoolCompany: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/companies/${id}`);
  },
  getSchoolCompanySupervisors: async (id: number | string, params?: QueryParams) => {
    return await api.get<PaginatedResponse<CompanySupervisor>>(`/v1/company/supervisors`, { params: { company_id: id, ...params } });
  }
};

