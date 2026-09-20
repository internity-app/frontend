import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { InternshipPeriod, QueryParams } from "@/types";
import { internshipPeriodsService } from "@/services";

export function useInternshipPeriodsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<InternshipPeriod>(
    queryKeys.periods(params),
    () => internshipPeriodsService.getInternshipPeriods(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useInternshipPeriodDetailQuery(id: number | string | null) {
  return useQuery<InternshipPeriod | null>({
    queryKey: queryKeys.periodDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await internshipPeriodsService.getInternshipPeriodById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}



