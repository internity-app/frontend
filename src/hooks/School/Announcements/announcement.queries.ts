import { useQuery, type UseQueryOptions } from '@tanstack/vue-query';
import { SchoolAnnouncementService } from '@/services/School/Announcements/announcement.service';
import { toast } from '@/lib/toast';
import { unref, computed, type MaybeRef } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useSchoolAnnouncementsQuery = (filters: MaybeRef<Record<string, unknown>>, options?: Omit<UseQueryOptions<Awaited<ReturnType<typeof SchoolAnnouncementService.getAnnouncements>>, AxiosError<ApiErrorResponse>, Awaited<ReturnType<typeof SchoolAnnouncementService.getAnnouncements>>, readonly unknown[]>, 'queryKey' | 'queryFn'>|Omit<UseQueryOptions<Awaited<ReturnType<typeof SchoolAnnouncementService.getAnnouncements>>, AxiosError<ApiErrorResponse>, Awaited<ReturnType<typeof SchoolAnnouncementService.getAnnouncements>>, readonly unknown[]>, 'queryKey' | 'queryFn'>) => {
  return useQuery({
    queryKey: ['school-announcements', filters],
    queryFn: () => SchoolAnnouncementService.getAnnouncements(unref(filters)),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
    ...options
  });
};

export const useSchoolAnnouncementDetailQuery = (id: MaybeRef<number | string | null>) => {
  return useQuery({
    queryKey: ['school-announcement', id],
    queryFn: () => {
      const unwrappedId = unref(id);
      if (!unwrappedId) throw new Error('ID is required');
      return SchoolAnnouncementService.getAnnouncementDetail(unwrappedId);
    },
    enabled: computed(() => !!unref(id)),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

