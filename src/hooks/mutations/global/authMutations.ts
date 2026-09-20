import { useMutation } from "@tanstack/react-query";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";
import { ForgotPasswordInput, ResetPasswordInput, ChangePasswordInput } from "@/schemas/global/authSchema";
import { authService } from "@/services";

export function useForgotPasswordMutation() {
  return useMutation<AxiosResponse<null>, AxiosError<ApiErrorResponse>, ForgotPasswordInput>({
    mutationFn: (payload) => authService.forgotPassword(payload),
  });
}

export function useResetPasswordMutation() {
  return useMutation<AxiosResponse<null>, AxiosError<ApiErrorResponse>, ResetPasswordInput>({
    mutationFn: (payload) => authService.resetPassword(payload),
  });
}

export function useChangePasswordMutation() {
  return useMutation<AxiosResponse<null>, AxiosError<ApiErrorResponse>, ChangePasswordInput>({
    mutationFn: (payload) => authService.changePassword(payload),
  });
}
