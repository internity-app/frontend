import { useMutation, useQueryClient } from "@tanstack/react-query";
import { followUpService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await followUpService.createSchoolFollowUp(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Catatan pembinaan berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await followUpService.updateSchoolFollowUp(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Catatan pembinaan berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.followUpDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await followUpService.deleteSchoolFollowUp(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Catatan pembinaan berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
