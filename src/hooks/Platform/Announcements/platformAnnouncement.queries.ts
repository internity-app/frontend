import { useQuery } from '@tanstack/vue-query';
import { PlatformAnnouncementService } from '@/services/Platform/Announcements/platformAnnouncement.service';
import type { PlatformAnnouncementFilters } from '@/types/Platform/Announcements/platformAnnouncement';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const usePlatformAnnouncementsQuery = (filters: Ref<PlatformAnnouncementFilters> | PlatformAnnouncementFilters) => {
  return useQuery({
    queryKey: ['platformAnnouncements', filters],
    queryFn: () => PlatformAnnouncementService.getPlatformAnnouncements(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useActivePlatformAnnouncementQuery = () => {
  return useQuery({
    queryKey: ['platformAnnouncementActive'],
    queryFn: () => PlatformAnnouncementService.getActiveAnnouncement(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlatformAnnouncementDetailQuery = (id: Ref<number | string> | number | string) => {
  return useQuery({
    queryKey: ['platformAnnouncement', id],
    queryFn: () => PlatformAnnouncementService.getAnnouncementDetail(unref(id)),
    enabled: !!unref(id),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
