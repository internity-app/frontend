import { api } from "@/lib/api";
import { WorkSchedule, BranchOverride, QueryParams, PaginatedMeta } from "@/types";
import { CompanyShiftInput, BranchCalendarOverrideInput } from "@/schemas/company/companySchema";

export const workSchedulesService = {
  getCompanyShifts: async (params?: QueryParams) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/work-schedules", { params });
  },
  getCompanyShiftById: async (id: number | string) => {
    return await api.get<WorkSchedule>(`/v1/company/work-schedules/${id}`);
  },
  createCompanyShift: async (data: CompanyShiftInput) => {
    return await api.post<WorkSchedule>("/v1/company/work-schedules", data);
  },
  updateCompanyShift: async (id: number | string, data: Partial<CompanyShiftInput>) => {
    return await api.put<WorkSchedule>(`/v1/company/work-schedules/${id}`, data);
  },
  deleteCompanyShift: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/work-schedules/${id}`);
  },
  getCompanyBranchOverrides: async (params?: QueryParams) => {
    return await api.get<{ data: BranchOverride[]; meta?: PaginatedMeta }>("/v1/company/branch-calendar-overrides", { params });
  },
  getCompanyBranchOverrideById: async (id: number | string) => {
    return await api.get<BranchOverride>(`/v1/company/branch-calendar-overrides/${id}`);
  },
  createCompanyBranchOverride: async (data: BranchCalendarOverrideInput) => {
    return await api.post<BranchOverride>("/v1/company/branch-calendar-overrides", data);
  },
  updateCompanyBranchOverride: async (id: number | string, data: Partial<BranchCalendarOverrideInput>) => {
    return await api.put<BranchOverride>(`/v1/company/branch-calendar-overrides/${id}`, data);
  },
  deleteCompanyBranchOverride: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/branch-calendar-overrides/${id}`);
  }
};
