import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlatformAnnouncementService } from '@/services/Platform/Announcements/platformAnnouncement.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { UpdatePlatformAnnouncementPayload } from '@/types/Platform/Announcements/platformAnnouncement';

export const useMarkPlatformAnnouncementReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.markAsRead,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncementActive'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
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
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useDeactivatePlatformAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: PlatformAnnouncementService.deactivateAnnouncement,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['platformAnnouncement'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
