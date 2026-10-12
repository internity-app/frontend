import { useQuery } from '@tanstack/vue-query';
import { NotificationService } from '@/services/Notifications/notification.service';
import type { NotificationFilters } from '@/types/Notifications/notification';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useNotificationsQuery = (filters: Ref<NotificationFilters> | NotificationFilters) => {
  return useQuery({
    queryKey: ['notifications', filters],
    queryFn: () => NotificationService.getNotifications(unref(filters)),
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
    // refetchInterval: 60 * 1000, // Poll every minute
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
