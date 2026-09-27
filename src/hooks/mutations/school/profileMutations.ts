import { AxiosResponse } from 'axios';
import { ApiErrorResponse, SchoolProfile, SchoolProfilePayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { profileService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useUpdateSchoolProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolProfile>, AxiosError<ApiErrorResponse>, SchoolProfilePayload>({
    mutationFn: async (payload) => {
      return await profileService.updateProfile(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.schoolProfile() });
      toast.success("Profil sekolah berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolProfile>, AxiosError<ApiErrorResponse>, SchoolProfilePayload>({
    mutationFn: (payload: SchoolProfilePayload) => profileService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
      toast.success("Profil berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
