import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService, systemService, authService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, UpdateProfilePayload, User, ChangePasswordPayload, ApiResponse } from "@/types";

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, UpdateProfilePayload>({
    mutationFn: (payload: UpdateProfilePayload) => userService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: (avatarFile: File) => userService.uploadAvatar(avatarFile),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

export function useUploadSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ file_path: string }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (formData: FormData) => systemService.uploadSignature(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}

export function useDeleteSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: () => systemService.deleteSignature(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}

export function useChangePasswordMutation() {
  return useMutation<AxiosResponse<ApiResponse<null>>, AxiosError<ApiErrorResponse>, ChangePasswordPayload>({
    mutationFn: (payload: ChangePasswordPayload) => authService.changePassword(payload),
  });
}
