import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { allocationsService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { InternshipPlacement, QueryParams } from "@/types";

export function useCompanyAllocationsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.allocations(params),
    () => allocationsService.getCompanyAllocations(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyAllocationDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<InternshipPlacement | null>({
    queryKey: queryKeys.allocationDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await allocationsService.getCompanyAllocationById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}
