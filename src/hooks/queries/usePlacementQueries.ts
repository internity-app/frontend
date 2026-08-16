import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { InternshipPlacement, QueryParams, Company } from "@/types";

export function usePlacementsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.placements(params as Record<string, unknown>),
    () => placementService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function usePlacementDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<InternshipPlacement | null>({
    queryKey: queryKeys.placementDetail(Number(id || 0)),
    queryFn: async () => {
      if (!id) return null;
      const res = await placementService.getPlacementById(id);
      return (res.data as unknown as { data?: InternshipPlacement })?.data || res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useRecommendedCompaniesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<Company>(
    queryKeys.recommendedCompanies(params as Record<string, unknown>),
    () => placementService.getRecommendedCompanies(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
