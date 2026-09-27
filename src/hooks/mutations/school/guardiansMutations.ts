import { AxiosResponse } from 'axios';
import { ApiErrorResponse, Guardian, GuardianPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { guardiansService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Guardian>, AxiosError<ApiErrorResponse>, GuardianPayload>({
    mutationFn: async (payload: GuardianPayload) => {
      return await guardiansService.createGuardian(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      toast.success("Wali siswa berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Guardian>, AxiosError<ApiErrorResponse>, { id: number | string; payload: GuardianPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: GuardianPayload }) => {
      return await guardiansService.updateGuardian(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      queryClient.invalidateQueries({ queryKey: queryKeys.guardianDetail(variables.id) });
      toast.success("Data wali siswa berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await guardiansService.deleteGuardian(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      toast.success("Data wali siswa berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
