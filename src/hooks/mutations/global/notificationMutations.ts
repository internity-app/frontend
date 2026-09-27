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
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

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
    onError: (err) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
      toast.success(res.data?.message || "Berhasil menandai dibaca");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
      toast.success(res.data?.message || "Berhasil menghapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await notificationService.deleteNotification(id);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
      toast.success(res.data?.message || "Berhasil menghapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useRegisterDeviceTokenMutation() {
  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, RegisterDeviceTokenPayload>({
    mutationFn: async (payload: RegisterDeviceTokenPayload) => {
      return await notificationService.registerDeviceToken(payload);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
