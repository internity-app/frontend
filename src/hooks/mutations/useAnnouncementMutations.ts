import { useMutation, useQueryClient } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError, AxiosResponse } from "axios";
import { Announcement, ApiErrorResponse } from "@/types";

export function useCreateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Announcement }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload: FormData) => {
      return await systemService.createAnnouncement(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
    },
  });
}

export function useUpdateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Announcement }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: FormData }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: FormData }) => {
      return await systemService.updateAnnouncement(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.announcementDetail(variables.id) });
    },
  });
}

export function useDeleteAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await systemService.deleteAnnouncement(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements() });
    },
  });
}
