import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, User } from "@/types";
import { ProfileSettingsInput } from "@/schemas/system/userSchema";
import { authService } from "@/services/global/authService";

export function useUpdateUserProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, ProfileSettingsInput>({
    mutationFn: (payload: ProfileSettingsInput) => authService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: (avatarFile: File) => authService.uploadAvatar(avatarFile),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

export function useUploadSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ file_path: string }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (formData: FormData) => authService.uploadSignature(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}

export function useDeleteSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<null>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: () => authService.deleteSignature(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}
