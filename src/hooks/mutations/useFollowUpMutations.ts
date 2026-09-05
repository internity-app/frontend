import { useMutation, useQueryClient } from "@tanstack/react-query";
import { followUpService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, FollowUp, StoreFollowUpPayload, UpdateFollowUpPayload } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FollowUp>, AxiosError<ApiErrorResponse>, StoreFollowUpPayload>({
    mutationFn: async (payload: StoreFollowUpPayload) => {
      return await followUpService.createSchoolFollowUp(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
    },
  });
}

export function useUpdateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FollowUp>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateFollowUpPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateFollowUpPayload }) => {
      return await followUpService.updateSchoolFollowUp(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUpDetail(variables.id) });
    },
  });
}

export function useDeleteFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await followUpService.deleteSchoolFollowUp(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
    },
  });
}
