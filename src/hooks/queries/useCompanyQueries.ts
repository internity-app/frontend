import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { companyService, placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import {
  Company,
  CompanyBranch,
  WorkSchedule,
  CompanySupervisor,
  InternshipPlacement,
  QueryParams,
  BranchOverride,
  AttendanceReport,
  DailyReport,
} from "@/types";

export function useCompaniesQuery(params?: QueryParams) {
  return usePaginatedQuery<Company>(
    queryKeys.companies(params),
    () => companyService.getSchoolCompanies(params),
    { placeholderData: (previousData) => previousData },
  );
}

export function useCompanyDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<Company | null>({
    queryKey: queryKeys.companyDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getSchoolCompanyById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyBranchesQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<CompanyBranch>(
    queryKeys.branches(params),
    () => companyService.getBranches(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyBranchDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<CompanyBranch | null>({
    queryKey: queryKeys.branchDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getBranchById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyShiftsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<WorkSchedule>(
    queryKeys.shifts(params),
    () => companyService.getShifts(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyShiftDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<WorkSchedule | null>({
    queryKey: queryKeys.shiftDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getWorkScheduleById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyStaffsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<CompanySupervisor>(
    queryKeys.staffs(params),
    () => companyService.getSupervisors(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyStaffDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<CompanySupervisor | null>({
    queryKey: queryKeys.staffDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getStaffById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyAllocationsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.allocations(params),
    () => placementService.getAllocations(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyBranchOverridesQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<BranchOverride>(
    queryKeys.schedules(params),
    () => companyService.getBranchCalendarOverrides(params),
    { placeholderData: (previousData) => previousData, enabled },
  );
}

export function useCompanyBranchOverrideDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<BranchOverride | null>({
    queryKey: queryKeys.branchOverrideDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getBranchCalendarOverrideById(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanySupervisorsQuery(
  companyId: number | string | null,
  params?: QueryParams,
  enabled: boolean = true,
) {
  return useQuery<CompanySupervisor[]>({
    queryKey: [...queryKeys.staffs(params), "company-supervisors", companyId || 0],
    queryFn: async () => {
      if (!companyId) return [];
      const res = await companyService.getSchoolCompanySupervisors(companyId, params);
      return res.data?.data || [];
    },
    enabled: Boolean(companyId) && enabled,
  });
}

export function useCompanyAttendanceReportQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<AttendanceReport>(
    queryKeys.companyAttendanceReports(params),
    () => companyService.getCompanyAttendanceReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyDailyReportQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.companyDailyReports(params),
    () => companyService.getCompanyDailyReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}


