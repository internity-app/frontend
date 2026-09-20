import { api } from "@/lib/api";
import { WorkSchedule, BranchOverride, QueryParams, PaginatedMeta } from "@/types";
import { CompanyShiftInput, BranchCalendarOverrideInput } from "@/schemas/company/companySchema";

export const workSchedulesService = {
  getShifts: async (params?: QueryParams) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/work-schedules", { params });
  },
  getShiftsById: async (id: number | string) => {
    return await api.get<WorkSchedule>(`/v1/company/work-schedules/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createShift: async (data: CompanyShiftInput) => {
    return await api.post<WorkSchedule>("/v1/company/work-schedules", data);
  },
  updateShift: async (id: number | string, data: Partial<CompanyShiftInput>) => {
    return await api.put<WorkSchedule>(`/v1/company/work-schedules/${id}`, data);
  },
  deleteShift: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/work-schedules/${id}`);
  },
  getBranchCalendarOverrides: async (params?: QueryParams) => {
    return await api.get<{ data: BranchOverride[]; meta?: PaginatedMeta }>("/v1/company/branch-calendar-overrides", { params });
  },
  getBranchCalendarOverrideById: async (id: number | string) => {
    return await api.get<BranchOverride>(`/v1/company/branch-calendar-overrides/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createBranchCalendarOverride: async (data: BranchCalendarOverrideInput) => {
    return await api.post<BranchOverride>("/v1/company/branch-calendar-overrides", data);
  },
  updateBranchCalendarOverride: async (id: number | string, data: Partial<BranchCalendarOverrideInput>) => {
    return await api.put<BranchOverride>(`/v1/company/branch-calendar-overrides/${id}`, data);
  },
  deleteBranchCalendarOverride: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/branch-calendar-overrides/${id}`);
  }
};
