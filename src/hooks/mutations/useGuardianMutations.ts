import { useMutation, useQueryClient } from "@tanstack/react-query";
import { guardianService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { CreateGuardianPayload, UpdateGuardianPayload } from "@/types";

export function useCreateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateGuardianPayload) => {
      const res = await guardianService.createGuardian(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data orang tua / wali murid berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["guardians"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateGuardianPayload }) => {
      const res = await guardianService.updateGuardian(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data wali murid berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["guardians"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.guardianDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await guardianService.deleteGuardian(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data wali murid berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["guardians"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
