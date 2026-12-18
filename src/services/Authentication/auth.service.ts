import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  LoginPayload,
  LoginResponseData,
  ForgotPasswordPayload,
  VerifyOtpPayload,
  ResetPasswordPayload,
  User,
  ChangePasswordPayload,
  SocialGoogleAuthPayload,
  LinkGoogleAccountPayload,
  UpdateProfilePayload,
  SignatureFile,
} from '@/types/Authentication/Auth';

export const AuthService = {
  async login(payload: LoginPayload): Promise<ApiResponse<LoginResponseData>> {
    const response = await api.post<ApiResponse<LoginResponseData>>('/v1/auth/login', payload);
    return response.data;
  },

  async googleLogin(payload: SocialGoogleAuthPayload): Promise<ApiResponse<LoginResponseData>> {
    const response = await api.post<ApiResponse<LoginResponseData>>('/v1/auth/social/google', payload);
    return response.data;
  },

  async linkGoogle(payload: LinkGoogleAccountPayload): Promise<ApiResponse<User>> {
    const response = await api.post<ApiResponse<User>>('/v1/auth/social/google/link', payload);
    return response.data;
  },

  async unlinkGoogle(): Promise<ApiResponse<User>> {
    const response = await api.delete<ApiResponse<User>>('/v1/auth/social/google/unlink');
    return response.data;
  },

  async logout(fcmToken?: string | null): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/logout', fcmToken ? { fcm_token: fcmToken } : undefined);
    return response.data;
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/forgot-password', payload);
    return response.data;
  },

  async verifyOtp(payload: VerifyOtpPayload): Promise<ApiResponse<{ reset_token: string }>> {
    const response = await api.post<ApiResponse<{ reset_token: string }>>('/v1/auth/forgot-password/verify-otp', payload);
    return response.data;
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/forgot-password/reset', payload);
    return response.data;
  },

  async getProfile(): Promise<ApiResponse<User>> {
    const response = await api.get<ApiResponse<User>>('/v1/user');
    return response.data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<ApiResponse<User>> {
    const formData = new FormData();
    formData.append('_method', 'PUT');
    if (payload.phone_number !== undefined) formData.append('phone_number', payload.phone_number);
    if (payload.locale) formData.append('locale', payload.locale);
    if (payload.birth_place !== undefined) formData.append('birth_place', payload.birth_place ?? '');
    if (payload.birth_date !== undefined) formData.append('birth_date', payload.birth_date ?? '');
    if (payload.avatar !== undefined) formData.append('avatar', payload.avatar ?? '');
    const response = await api.post<ApiResponse<User>>('/v1/auth/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/change-password', payload);
    return response.data;
  },

  async getSignature(): Promise<ApiResponse<SignatureFile | null>> {
    const response = await api.get<ApiResponse<SignatureFile | null>>('/v1/auth/signature');
    return response.data;
  },

  async uploadSignature(payload: FormData): Promise<ApiResponse<SignatureFile>> {
    const response = await api.post<ApiResponse<SignatureFile>>('/v1/auth/signature', payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async deleteSignature(): Promise<ApiResponse> {
    const response = await api.delete<ApiResponse>('/v1/auth/signature');
    return response.data;
  },
};
