import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { workSchedulesService } from "@/services/company/workSchedulesService";
import { queryKeys } from "@/constants/queryKeys";
import { WorkSchedule, BranchOverride, QueryParams } from "@/types";

export function useCompanyShiftsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<WorkSchedule>(
    queryKeys.shifts(params),
    () => workSchedulesService.getCompanyShifts(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyShiftDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<WorkSchedule | null>({
    queryKey: queryKeys.shiftDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await workSchedulesService.getCompanyShiftById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyBranchOverridesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<BranchOverride>(
    queryKeys.schedules(params),
    () => workSchedulesService.getCompanyBranchOverrides(params),
    { placeholderData: (previousData) => previousData, enabled },
  );
}

export function useCompanyBranchOverrideDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<BranchOverride | null>({
    queryKey: queryKeys.branchOverrideDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await workSchedulesService.getCompanyBranchOverrideById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

