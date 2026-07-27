import { api } from "@/lib/api";
import { Company, CompanyBranch, WorkSchedule, User, PaginatedMeta } from "@/types";

export const companyService = {
  getCompanies: async (params?: Record<string, any>) => {
    return await api.get<{ data: Company[]; meta?: PaginatedMeta }>("/v1/companies", { params });
  },

  getCompanyById: async (id: number | string) => {
    return await api.get<{ data: Company }>(`/v1/companies/${id}`);
  },

  createCompany: async (data: Partial<Company>) => {
    return await api.post("/v1/companies", data);
  },

  updateCompany: async (id: number | string, data: Partial<Company>) => {
    return await api.put(`/v1/companies/${id}`, data);
  },

  deleteCompany: async (id: number | string) => {
    return await api.delete(`/v1/companies/${id}`);
  },

  // Company Branches
  getBranches: async (params?: Record<string, any>) => {
    return await api.get<{ data: CompanyBranch[]; meta?: PaginatedMeta }>("/v1/company-branches", { params });
  },

  createBranch: async (data: Partial<CompanyBranch>) => {
    return await api.post("/v1/company-branches", data);
  },

  updateBranch: async (id: number | string, data: Partial<CompanyBranch>) => {
    return await api.put(`/v1/company-branches/${id}`, data);
  },

  deleteBranch: async (id: number | string) => {
    return await api.delete(`/v1/company-branches/${id}`);
  },

  // Staffs & Mentors
  getStaffs: async (params?: Record<string, any>) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/company/staffs", { params });
  },

  createStaff: async (data: Partial<User>) => {
    return await api.post("/v1/company/staffs", data);
  },

  updateStaff: async (id: number | string, data: Partial<User>) => {
    return await api.put(`/v1/company/staffs/${id}`, data);
  },

  deleteStaff: async (id: number | string) => {
    return await api.delete(`/v1/company/staffs/${id}`);
  },

  // Shifts / Work Schedules
  getShifts: async (params?: Record<string, any>) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/shifts", { params });
  },

  createShift: async (data: Partial<WorkSchedule>) => {
    return await api.post("/v1/company/shifts", data);
  },

  updateShift: async (id: number | string, data: Partial<WorkSchedule>) => {
    return await api.put(`/v1/company/shifts/${id}`, data);
  },

  deleteShift: async (id: number | string) => {
    return await api.delete(`/v1/company/shifts/${id}`);
  },

  // Profile
  getProfile: async () => {
    return await api.get<{ data: Company }>("/v1/company/profile");
  },

  updateProfile: async (data: Partial<Company>) => {
    return await api.put("/v1/company/profile", data);
  },
};
