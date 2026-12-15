import { useQuery } from '@tanstack/vue-query';
import { NotificationService } from '@/services/Notifications/notification.service';
import type { NotificationFilters } from '@/types/Notifications/notification';
import type { MaybeRef, Ref } from 'vue';
import { computed, unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useNotificationsQuery = (
  filters: Ref<NotificationFilters> | NotificationFilters,
  enabled?: MaybeRef<boolean>,
) => {
  return useQuery({
    queryKey: ['notifications', filters],
    queryFn: () => NotificationService.getNotifications(unref(filters)),
    enabled: computed(() => (enabled === undefined ? true : unref(enabled))),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useUnreadCountQuery = () => {
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => NotificationService.getUnreadCount(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
