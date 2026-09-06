import { api } from "@/lib/api";
import { ForgotPasswordPayload, ResetPasswordPayload, ChangePasswordPayload, ApiResponse } from "@/types";

export const authService = {
  forgotPassword: async (payload: ForgotPasswordPayload) => {
    return await api.post<{ message: string }>("/v1/auth/forgot-password", payload);
  },

  resetPassword: async (payload: ResetPasswordPayload) => {
    return await api.post<{ message: string }>("/v1/auth/forgot-password/reset", payload);
  },

  changePassword: async (payload: ChangePasswordPayload) => {
    return await api.post<ApiResponse<null>>("/v1/auth/change-password", payload);
  },
};
