import { AxiosResponse } from 'axios';
import { ApiErrorResponse, SchoolProfile, SchoolProfilePayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { profileService } from '@/services';

export function useUpdateSchoolProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolProfile>, AxiosError<ApiErrorResponse>, SchoolProfilePayload>({
    mutationFn: async (payload) => {
      return await profileService.updateProfile(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.schoolProfile() });
    },
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolProfile>, AxiosError<ApiErrorResponse>, SchoolProfilePayload>({
    mutationFn: (payload: SchoolProfilePayload) => profileService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

