import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, User } from "@/types";
import { ProfileSettingsInput } from "@/schemas/system/userSchema";
import { authService } from "@/services/global/authService";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useUpdateUserProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, ProfileSettingsInput>({
    mutationFn: (payload: ProfileSettingsInput) => authService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
      toast.success("Profil berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: (avatarFile: File) => authService.uploadAvatar(avatarFile),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
      toast.success("Avatar berhasil diunggah");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUploadSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ file_path: string; message?: string }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (formData: FormData) => authService.uploadSignature(formData),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
      toast.success(res.data?.message || "Tanda tangan berhasil diunggah");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: () => authService.deleteSignature(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
      toast.success(res.data?.message || "Tanda tangan berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
