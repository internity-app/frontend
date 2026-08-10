import { useMutation, useQueryClient } from "@tanstack/react-query";
import { followUpService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
export function useCreateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, Record<string, unknown>>({
    mutationFn: async (payload: Record<string, unknown>) => {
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

  return useMutation<unknown, Error, { id: number | string; payload: Record<string, unknown> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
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

  return useMutation<unknown, Error, number | string>({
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
