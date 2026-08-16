import { useMutation, useQueryClient } from "@tanstack/react-query";
import { followUpService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { ApiErrorResponse, FollowUp, StoreFollowUpPayload, UpdateFollowUpPayload } from "@/types";
import { AxiosError } from "axios";

export function useCreateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<FollowUp, AxiosError<ApiErrorResponse>, StoreFollowUpPayload>({
    mutationFn: async (payload: StoreFollowUpPayload) => {
      const res = await followUpService.createSchoolFollowUp(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Catatan pembinaan berhasil ditambahkan");
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
    },
  });
}

export function useUpdateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<FollowUp, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateFollowUpPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateFollowUpPayload }) => {
      const res = await followUpService.updateSchoolFollowUp(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Catatan pembinaan berhasil diperbarui");
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUpDetail(variables.id) });
    },
  });
}

export function useDeleteFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<null, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await followUpService.deleteSchoolFollowUp(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Catatan pembinaan berhasil dihapus");
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
    },
  });
}
