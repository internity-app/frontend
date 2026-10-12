import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SchoolAnnouncementService } from '@/services/School/Announcements/announcement.service';
import { toast } from '@/lib/toast';
import type { AnnouncementPayload } from '@/types/School/Announcements/announcement';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

export const useCreateAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AnnouncementPayload) => SchoolAnnouncementService.createAnnouncement(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-announcements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useUpdateAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string, payload: AnnouncementPayload }) => 
      SchoolAnnouncementService.updateAnnouncement(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['school-announcement'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useDeleteAnnouncementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => SchoolAnnouncementService.deleteAnnouncement(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-announcements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};
