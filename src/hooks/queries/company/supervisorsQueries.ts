import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { supervisorsService } from "@/services/company/supervisorsService";
import { queryKeys } from "@/constants/queryKeys";
import { CompanySupervisor, QueryParams } from "@/types";

export function useCompanyStaffsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<CompanySupervisor>(
    queryKeys.staffs(params),
    () => supervisorsService.getSupervisors(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyStaffDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<CompanySupervisor | null>({
    queryKey: queryKeys.staffDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await supervisorsService.getStaffById(id);
      return (res.data as unknown as CompanySupervisor) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

