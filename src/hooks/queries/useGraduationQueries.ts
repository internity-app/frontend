import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { placementService } from "@/services";
import { InternshipPlacement } from "@/types";
export function useGraduationPlacementsQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.graduation(params),
    () => placementService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
