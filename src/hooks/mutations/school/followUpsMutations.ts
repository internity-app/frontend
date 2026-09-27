import { AxiosResponse } from 'axios';
import { ApiErrorResponse, FollowUp } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { followUpsService } from '@/services';
import { FollowUpInput } from "@/schemas/system/followUpSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FollowUp>, AxiosError<ApiErrorResponse>, FollowUpInput>({
    mutationFn: async (payload: FollowUpInput) => {
      return await followUpsService.createSchoolFollowUp(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
      toast.success("Tindak lanjut berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<FollowUp>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<FollowUpInput> }>({
    mutationFn: async ({ id, payload }) => {
      return await followUpsService.updateSchoolFollowUp(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUpDetail(variables.id) });
      toast.success("Tindak lanjut berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteFollowUpMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await followUpsService.deleteSchoolFollowUp(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.followUps() });
      toast.success("Tindak lanjut berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
