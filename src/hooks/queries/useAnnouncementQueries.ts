import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Announcement, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useAnnouncementsQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<Announcement>(
    queryKeys.announcements(params as Record<string, unknown>),
    () => systemService.getAnnouncements(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useAnnouncementDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<Announcement | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.announcementDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await systemService.getAnnouncementById(id);
      return (res.data || null) as Announcement | null;
    },
    enabled: Boolean(id) && enabled,
  });
}
