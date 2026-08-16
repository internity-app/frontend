import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { placementService } from "@/services";
import { InternshipPlacement, QueryParams } from "@/types";

export function useGraduationPlacementsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.graduation(params as Record<string, unknown>),
    () => placementService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
