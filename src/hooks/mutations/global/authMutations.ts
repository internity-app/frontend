import { useMutation } from "@tanstack/react-query";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";
import { ForgotPasswordInput, ResetPasswordPayload, ChangePasswordInput, VerifyOtpInput, ActivateCompanyPayload } from "@/schemas/global/authSchema";
import { authService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useForgotPasswordMutation() {
  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, ForgotPasswordInput>({
    mutationFn: (payload) => authService.forgotPassword(payload),
    onSuccess: () => {
      toast.success("Tautan berhasil dikirim");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useVerifyOtpMutation() {
  return useMutation<AxiosResponse<{ reset_token: string }>, AxiosError<ApiErrorResponse>, VerifyOtpInput>({
    mutationFn: (payload) => authService.verifyOtp(payload),
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useResetPasswordMutation() {
  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, ResetPasswordPayload>({
    mutationFn: (payload) => authService.resetPassword(payload),
    onSuccess: () => {
      toast.success("Kata sandi berhasil diatur ulang");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useChangePasswordMutation() {
  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, ChangePasswordInput>({
    mutationFn: (payload) => authService.changePassword(payload),
    onSuccess: () => {
      toast.success("Kata sandi berhasil diubah");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
export function useActivateCompanyMutation(token: string) {
  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, ActivateCompanyPayload>({
    mutationFn: async (payload: ActivateCompanyPayload) => {
      return await authService.activateCompany(token, payload);
    },
    onSuccess: (res) => {
      toast.success(res.data?.message || "Akun berhasil diaktifkan", "Sukses");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Gagal mengaktifkan akun"), "Gagal");
    },
  });
}
