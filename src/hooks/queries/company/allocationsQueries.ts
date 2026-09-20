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
    () => allocationsService.getAllocations(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}
