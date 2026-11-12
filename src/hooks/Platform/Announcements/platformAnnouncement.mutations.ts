import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlatformAnnouncementService } from '@/services/Platform/Announcements/platformAnnouncement.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse, ApiResponse, BulkResult } from '@/types/api';
import type {
  ActivePlatformAnnouncementResponse,
  BulkPlatformAnnouncementsPayload,
  UpdatePlatformAnnouncementPayload
} from '@/types/Platform/Announcements/platformAnnouncement';

export const useMarkPlatformAnnouncementReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.markAsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['platformAnnouncementActive'] });
      const previous = queryClient.getQueryData<ActivePlatformAnnouncementResponse>(['platformAnnouncementActive']);
      queryClient.setQueryData<ActivePlatformAnnouncementResponse>(['platformAnnouncementActive'], (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: {
            ...old.data,
            is_read: true,
          },
        };
      });
      return { previous };
    },
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['platformAnnouncementActive'], context.previous);
      }
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useCreatePlatformAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.createAnnouncement,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useUpdatePlatformAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: UpdatePlatformAnnouncementPayload }) => 
      PlatformAnnouncementService.updateAnnouncement(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncement'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useDeletePlatformAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.deleteAnnouncement,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useActivatePlatformAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.activateAnnouncement,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncement'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

const useBulkAnnouncementMutation = (mutationFn: (payload: BulkPlatformAnnouncementsPayload) => Promise<ApiResponse<BulkResult>>) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncement'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useBulkActivatePlatformAnnouncementsMutation = () =>
  useBulkAnnouncementMutation(PlatformAnnouncementService.bulkActivateAnnouncements);

export const useBulkDeactivatePlatformAnnouncementsMutation = () =>
  useBulkAnnouncementMutation(PlatformAnnouncementService.bulkDeactivateAnnouncements);

export const useDeactivatePlatformAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.deactivateAnnouncement,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncement'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
