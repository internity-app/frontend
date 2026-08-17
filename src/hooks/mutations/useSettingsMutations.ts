import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService, systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, UpdateProfilePayload } from "@/types";

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, UpdateProfilePayload | FormData>({
    mutationFn: (data) => userService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

export function useUploadSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (formData: FormData) => systemService.uploadSignature(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}

export function useDeleteSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: () => systemService.deleteSignature(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}
