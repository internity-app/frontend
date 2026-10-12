import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { NotificationService } from '@/services/Notifications/notification.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useMarkAsReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: NotificationService.markAsRead,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useBatchReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: NotificationService.batchRead,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useBatchDeleteMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: NotificationService.batchDelete,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useDeleteNotificationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: NotificationService.deleteNotification,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useRegisterDeviceTokenMutation = () => {
  return useMutation({
    mutationFn: NotificationService.registerDeviceToken,
    onSuccess: (res) => {
      console.log('Device token registered:', res.message);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      console.error('Failed to register device token:', error.response?.data?.message);
    },
  });
};
