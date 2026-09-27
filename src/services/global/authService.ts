import { api } from "@/lib/api";
import { User } from "@/types";
import { ForgotPasswordInput, ResetPasswordPayload, ChangePasswordInput, VerifyOtpInput } from "@/schemas/global/authSchema";
import { ProfileSettingsInput } from "@/schemas/system/userSchema";

export const authService = {
  forgotPassword: async (payload: ForgotPasswordInput) => {
    return await api.post<{ message?: string }>("/v1/auth/forgot-password", payload);
  },

  verifyOtp: async (payload: VerifyOtpInput) => {
    return await api.post<{ data: { reset_token: string }; message?: string }>("/v1/auth/forgot-password/verify-otp", payload);
  },

  resetPassword: async (payload: ResetPasswordPayload) => {
    return await api.post<{ message?: string }>("/v1/auth/forgot-password/reset", payload);
  },

  changePassword: async (payload: ChangePasswordInput) => {
    return await api.post<{ message?: string }>("/v1/auth/change-password", payload);
  },

  updateProfile: async (data: ProfileSettingsInput) => {
    return await api.put<User>("/v1/auth/profile", data);
  },

  uploadAvatar: async (avatarFile: File) => {
    const formData = new FormData();
    formData.append("avatar", avatarFile);
    formData.append("_method", "PUT");

    return await api.post<User>("/v1/auth/profile", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  getSignature: async () => {
    return await api.get<{ file_path: string }>("/v1/auth/signature");
  },

  uploadSignature: async (data: FormData) => {
    return await api.post<{ file_path: string }>("/v1/auth/signature", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteSignature: async () => {
    return await api.delete<{ message?: string }>("/v1/auth/signature");
  },
};
