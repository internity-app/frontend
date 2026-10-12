import api from '@/plugins/axios';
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
} from '@/types/Authentication/Auth';

export const AuthService = {
  /**
   * Authenticate user and retrieve access token
   */
  async login(payload: LoginPayload): Promise<ApiResponse<LoginResponseData>> {
    const response = await api.post<ApiResponse<LoginResponseData>>('/v1/auth/login', payload);
    return response.data;
  },

  /**
   * Authenticate user via Google OIDC
   */
  async googleLogin(payload: SocialGoogleAuthPayload): Promise<ApiResponse<LoginResponseData>> {
    const response = await api.post<ApiResponse<LoginResponseData>>('/v1/auth/social/google', payload);
    return response.data;
  },

  /**
   * Invalidate session and destroy tokens
   */
  async logout(): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/logout');
    return response.data;
  },

  /**
   * Request OTP for password reset
   */
  async forgotPassword(payload: ForgotPasswordPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/forgot-password', payload);
    return response.data;
  },

  /**
   * Verify OTP and receive reset token
   */
  async verifyOtp(payload: VerifyOtpPayload): Promise<ApiResponse<{ reset_token: string }>> {
    const response = await api.post<ApiResponse<{ reset_token: string }>>('/v1/auth/forgot-password/verify-otp', payload);
    return response.data;
  },

  /**
   * Reset user password
   */
  async resetPassword(payload: ResetPasswordPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/forgot-password/reset', payload);
    return response.data;
  },

  /**
   * Fetch currently authenticated user profile
   */
  async getProfile(): Promise<ApiResponse<User>> {
    const response = await api.get<ApiResponse<User>>('/v1/user');
    return response.data;
  },

  async updateProfile(payload: { phone_number?: string }): Promise<ApiResponse<User>> {
    const response = await api.put<ApiResponse<User>>('/v1/auth/profile', payload);
    return response.data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<ApiResponse> {
    const response = await api.post<ApiResponse>('/v1/auth/change-password', payload);
    return response.data;
  },

  async getSignature(): Promise<ApiResponse<{ signature_url: string }>> {
    const response = await api.get<ApiResponse<{ signature_url: string }>>('/v1/auth/signature');
    return response.data;
  },

  async uploadSignature(payload: FormData): Promise<ApiResponse<{ signature_url: string }>> {
    const response = await api.post<ApiResponse<{ signature_url: string }>>('/v1/auth/signature', payload, {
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
