import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { companyService, placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Company, CompanyBranch, WorkSchedule, CompanySupervisor, InternshipPlacement, QueryParams, BranchOverride, NationalHoliday } from "@/types";

export function useCompaniesQuery(params?: QueryParams) {
  return usePaginatedQuery<Company>(
    queryKeys.companies(params as Record<string, unknown>),
    () => companyService.getSchoolCompanies(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useCompanyDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.companyDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getSchoolCompanyById(id);
      return (res.data?.data || res.data || null) as Company | null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyBranchesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<CompanyBranch>(
    queryKeys.branches(params as Record<string, unknown>),
    () => companyService.getBranches(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyBranchDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.branchDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getBranchById(id);
      return (res.data?.data || res.data || null) as CompanyBranch | null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyShiftsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<WorkSchedule>(
    queryKeys.shifts(params as Record<string, unknown>),
    () => companyService.getShifts(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyShiftDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.shiftDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getWorkScheduleById(id);
      return (res.data?.data || res.data || null) as WorkSchedule | null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyStaffsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<CompanySupervisor>(
    queryKeys.staffs(params as Record<string, unknown>),
    () => companyService.getSupervisors(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyStaffDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.staffDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getStaffById(id);
      return (res.data?.data || res.data || null) as unknown as CompanySupervisor | null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyAllocationsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.allocations(params as Record<string, unknown>),
    () => placementService.getAllocations(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyBranchOverridesQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.schedules(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await companyService.getBranchCalendarOverrides(params);
      const items = res.data?.data || res.data || [];
      return Array.isArray(items) ? (items as BranchOverride[]) : [];
    },
    enabled,
  });
}

import { systemService } from "@/services";

export function useNationalHolidaysQuery(year: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ["system", "holidays", year],
    queryFn: async () => {
      const res = await systemService.getCalendarInfo({ year });
      const items = res.data?.data?.holidays || res.data?.holidays || [];
      return Array.isArray(items) ? (items as NationalHoliday[]) : [];
    },
    enabled,
  });
}
