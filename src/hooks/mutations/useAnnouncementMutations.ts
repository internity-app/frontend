import { useMutation, useQueryClient } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { AxiosError } from "axios";
import { Announcement, ApiResponse, ApiErrorResponse } from "@/types";

export function useCreateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Announcement>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload: FormData) => {
      const res = await systemService.createAnnouncement(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pengumuman berhasil diterbitkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
    },
  });
}

export function useUpdateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Announcement>, AxiosError<ApiErrorResponse>, { id: number | string; payload: FormData }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: FormData }) => {
      const res = await systemService.updateAnnouncement(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Pengumuman berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.announcementDetail(variables.id) });
    },
  });
}

export function useDeleteAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<null>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await systemService.deleteAnnouncement(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pengumuman berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
    },
  });
}
