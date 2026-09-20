import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { followUpsService } from "@/services";
import { FollowUp, QueryParams } from "@/types";

export function useFollowUpsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<FollowUp>(
    queryKeys.followUps(params),
    () => followUpsService.getSchoolFollowUps(params),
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
      const res = await followUpsService.getSchoolFollowUpById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}



