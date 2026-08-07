import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { placementService } from "@/services";

export function useGraduationPlacementsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.graduation(params),
    queryFn: async () => {
      const res = await placementService.getPlacements(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
