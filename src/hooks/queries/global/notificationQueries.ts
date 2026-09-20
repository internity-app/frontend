import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { notificationService } from "@/services/global/notificationService";
import { queryKeys } from "@/constants/queryKeys";
import { AppNotification, QueryParams } from "@/types";

export function useNotificationsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AppNotification>(
    queryKeys.notifications(params),
    () => notificationService.getNotifications(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useNotificationUnreadCountQuery(enabled = true) {
  return useQuery<number>({
    queryKey: queryKeys.notificationUnreadCount(),
    queryFn: async () => {
      const res = await notificationService.getUnreadCount();
      return res.data?.unread_count ?? 0;
    },
    enabled,
    refetchInterval: 15000,
    staleTime: 10000,
  });
}
