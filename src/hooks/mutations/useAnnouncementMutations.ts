import { useMutation, useQueryClient } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: FormData) => {
      const res = await systemService.createAnnouncement(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pengumuman berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: FormData }) => {
      const res = await systemService.updateAnnouncement(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Pengumuman berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.announcementDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await systemService.deleteAnnouncement(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pengumuman berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
