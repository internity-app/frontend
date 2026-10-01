import { api } from "@/lib/api";
import { Company, PaginatedResponse, QueryParams, CompanySupervisor, ImportBatchItem } from "@/types";
import { CreateSchoolCompanyInput, UpdateSchoolCompanyInput } from "@/schemas/company/companySchema";

export const companiesService = {
  getSchoolCompanies: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Company>>("/v1/school/companies", { params });
  },
  getSchoolCompanyById: async (id: number | string) => {
    return await api.get<Company>(`/v1/school/companies/${id}`);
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
  },
  downloadImportTemplate: async () => {
    return await api.get<Blob>("/v1/school/companies/import-template", { responseType: "blob" });
  },
  importCompanies: async (file: File, duplicateStrategy: string, schoolId?: string | number) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("duplicate_strategy", duplicateStrategy);
    if (schoolId) {
      formData.append("school_id", schoolId.toString());
    }
    
    return await api.post<ImportBatchItem>("/v1/school/companies/import", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  }
};

