import { useQuery } from "@tanstack/react-query";
import { followUpService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useFollowUpsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.followUps(params),
    queryFn: async () => {
      const res = await followUpService.getSchoolFollowUps(params);
      return res.data;
    },
    enabled,
  });
}

export function useFollowUpDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.followUpDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await followUpService.getSchoolFollowUpById(id);
      return res.data?.data || res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
