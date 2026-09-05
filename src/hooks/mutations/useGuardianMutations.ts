import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { guardianService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Guardian, GuardianPayload, ApiErrorResponse } from "@/types";

export function useCreateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Guardian>, AxiosError<ApiErrorResponse>, GuardianPayload>({
    mutationFn: async (payload: GuardianPayload) => {
      return await guardianService.createGuardian(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
    },
  });
}

export function useUpdateGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Guardian>, AxiosError<ApiErrorResponse>, { id: number | string; payload: GuardianPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: GuardianPayload }) => {
      return await guardianService.updateGuardian(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      queryClient.invalidateQueries({ queryKey: queryKeys.guardianDetail(variables.id) });
    },
  });
}

export function useDeleteGuardianMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await guardianService.deleteGuardian(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.guardians() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}
