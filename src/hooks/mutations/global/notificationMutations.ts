import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/global/notificationService";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse } from "@/types";
import {
  BatchReadNotificationPayload,
  BatchDeleteNotificationPayload,
  RegisterDeviceTokenPayload,
} from "@/schemas/global/notificationSchema";
import { AxiosError, AxiosResponse } from "axios";

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await notificationService.markAsRead(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
    },
  });
}

export function useBatchReadNotificationsMutation() {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<{ data: { affected_count: number }; message: string }>,
    AxiosError<ApiErrorResponse>,
    BatchReadNotificationPayload
  >({
    mutationFn: async (payload: BatchReadNotificationPayload) => {
      return await notificationService.batchRead(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
    },
  });
}

export function useBatchDeleteNotificationsMutation() {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<{ data: { affected_count: number }; message: string }>,
    AxiosError<ApiErrorResponse>,
    BatchDeleteNotificationPayload
  >({
    mutationFn: async (payload: BatchDeleteNotificationPayload) => {
      return await notificationService.batchDelete(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
    },
  });
}

export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await notificationService.deleteNotification(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
    },
  });
}

export function useRegisterDeviceTokenMutation() {
  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, RegisterDeviceTokenPayload>({
    mutationFn: async (payload: RegisterDeviceTokenPayload) => {
      return await notificationService.registerDeviceToken(payload);
    },
  });
}
