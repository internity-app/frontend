import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { guardianService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { CreateGuardianPayload, UpdateGuardianPayload, ApiErrorResponse } from "@/types";

export function useCreateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, CreateGuardianPayload>({
    mutationFn: async (payload: CreateGuardianPayload) => {
      const res = await guardianService.createGuardian(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data orang tua / wali murid berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
    },
  });
}

export function useUpdateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateGuardianPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateGuardianPayload }) => {
      const res = await guardianService.updateGuardian(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data wali murid berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      queryClient.invalidateQueries({ queryKey: queryKeys.guardianDetail(variables.id) });
    },
  });
}

export function useDeleteGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await guardianService.deleteGuardian(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data wali murid berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}
