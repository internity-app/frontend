import { useMutation } from "@tanstack/react-query";
import { authService } from "@/services";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, ForgotPasswordPayload, ResetPasswordPayload, ChangePasswordPayload, ApiResponse } from "@/types";

export function useForgotPasswordMutation() {
  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, ForgotPasswordPayload>({
    mutationFn: (payload) => authService.forgotPassword(payload),
  });
}

export function useResetPasswordMutation() {
  return useMutation<AxiosResponse<{ message: string }>, AxiosError<ApiErrorResponse>, ResetPasswordPayload>({
    mutationFn: (payload) => authService.resetPassword(payload),
  });
}

export function useChangePasswordMutation() {
  return useMutation<AxiosResponse<ApiResponse<null>>, AxiosError<ApiErrorResponse>, ChangePasswordPayload>({
    mutationFn: (payload) => authService.changePassword(payload),
  });
}
