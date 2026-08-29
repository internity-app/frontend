import { useMutation, useQueryClient } from "@tanstack/react-query";
import { schoolService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolProfilePayload, ApiErrorResponse, SchoolProfile } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useUpdateSchoolProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolProfile>, AxiosError<ApiErrorResponse>, SchoolProfilePayload>({
    mutationFn: async (payload) => {
      return await schoolService.updateProfile(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.schoolProfile() });
    },
  });
}