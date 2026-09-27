import { AxiosResponse } from 'axios';
import { Announcement, ApiErrorResponse } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { announcementsAndVacanciesService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Announcement }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload: FormData) => {
      return await announcementsAndVacanciesService.createAnnouncement(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
      toast.success("Pengumuman berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Announcement }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: FormData }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: FormData }) => {
      return await announcementsAndVacanciesService.updateAnnouncement(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.announcementDetail(variables.id) });
      toast.success("Pengumuman berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await announcementsAndVacanciesService.deleteAnnouncement(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
      toast.success("Pengumuman berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
