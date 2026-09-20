import { AxiosError } from 'axios';
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { Announcement, ApiErrorResponse, QueryParams } from '@/types';
import { announcementsAndVacanciesService } from '@/services';

export function useAnnouncementsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<Announcement>(
    queryKeys.announcements(params),
    () => announcementsAndVacanciesService.getAnnouncements(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useAnnouncementDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<Announcement | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.announcementDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await announcementsAndVacanciesService.getAnnouncementById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}



