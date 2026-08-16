import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { companyService, placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Company, CompanyBranch, WorkSchedule, CompanySupervisor, InternshipPlacement, QueryParams, BranchOverride } from "@/types";

export function useCompaniesQuery(params?: QueryParams) {
  return usePaginatedQuery<Company>(
    queryKeys.companies(params as Record<string, unknown>),
    () => companyService.getSchoolCompanies(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useCompanyDetailQuery(id: number | string | null, enabled: boolean = true) {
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

export function useSchoolCompanySupervisorsQuery(companyId: number | string | null, enabled: boolean = true) {
  return useQuery<CompanySupervisor[]>({
    queryKey: ["schoolCompanySupervisors", companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const res = await companyService.getSchoolCompanySupervisors(companyId);
      return res.data?.data || [];
    },
    enabled: Boolean(companyId) && enabled,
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

export function useCompanyShiftsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<WorkSchedule>(
    queryKeys.shifts(params as Record<string, unknown>),
    () => companyService.getShifts(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyShiftDetailQuery(id: number | string | null, enabled: boolean = true) {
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

export function useCompanyStaffsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<CompanySupervisor>(
    queryKeys.staffs(params as Record<string, unknown>),
    () => companyService.getSupervisors(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyStaffDetailQuery(id: number | string | null, enabled: boolean = true) {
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

export function useCompanyAllocationsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.allocations(params as Record<string, unknown>),
    () => placementService.getAllocations(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useCompanyAllocationDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<InternshipPlacement | null>({
    queryKey: queryKeys.allocationDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      // using getPlacementById from placementService because there is no specific getAllocationById
      const res = await placementService.getPlacementById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

// ---------------------------------------------------------------------------
// 7. Branch Calendar Overrides
// ---------------------------------------------------------------------------
export function useCompanyBranchOverridesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<BranchOverride>(
    queryKeys.schedules(params as Record<string, unknown>),
    () => companyService.getBranchCalendarOverrides(params),
    { placeholderData: (previousData) => previousData, enabled }
  );
}
