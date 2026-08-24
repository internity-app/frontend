import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { followUpService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { FollowUp, QueryParams } from "@/types";

export function useFollowUpsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<FollowUp>(
    queryKeys.followUps(params),
    () => followUpService.getSchoolFollowUps(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useFollowUpDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<FollowUp | null>({
    queryKey: queryKeys.followUpDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await followUpService.getSchoolFollowUpById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}
