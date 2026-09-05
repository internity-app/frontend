import { api } from "@/lib/api";
import { ForgotPasswordPayload, ResetPasswordPayload } from "@/types";

export const authService = {
  forgotPassword: async (payload: ForgotPasswordPayload) => {
    return await api.post<{ message: string }>("/v1/auth/forgot-password", payload);
  },

  resetPassword: async (payload: ResetPasswordPayload) => {
    return await api.post<{ message: string }>("/v1/auth/forgot-password/reset", payload);
  },
};
