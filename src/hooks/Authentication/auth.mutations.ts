import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AuthService } from '@/services/Authentication/auth.service';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/lib/toast';
import { useRouter, type Router } from 'vue-router';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

/**
 * Tujuan setelah login: ?redirect=/path (hanya path internal), default /dashboard
 */
const resolveLoginRedirect = (router: Router): string => {
  const redirect = router.currentRoute.value.query.redirect;
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect;
  }
  return '/dashboard';
};

/**
 * Mutation for user login
 */
export const useLoginMutation = () => {
  const authStore = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: AuthService.login,
    onSuccess: (res) => {
      authStore.setAuth(res.data.access_token, res.data.user, res.data.expires_in);
      toast.success(res.message);
      router.push(resolveLoginRedirect(router));
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};

/**
 * Mutation for user logout
 */

/**
 * Mutation for Google OIDC Login
 */
export const useGoogleLoginMutation = () => {
  const authStore = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: AuthService.googleLogin,
    onSuccess: (res) => {
      authStore.setAuth(res.data.access_token, res.data.user, res.data.expires_in);
      toast.success(res.message);
      router.push(resolveLoginRedirect(router));
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string || "Google Login failed");
    },
  });
};
export const useLogoutMutation = () => {
  const authStore = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: AuthService.logout,
    onSuccess: (res) => {
      authStore.clearState();
      queryClient.clear();
      toast.success(res.message);
      router.push('/login');
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      authStore.clearState();
      queryClient.clear();
      toast.error(error.response?.data?.message as string);
      router.push('/login');
    },
  });
};

/**
 * Mutation for requesting forgot password OTP
 */
export const useForgotPasswordMutation = () => {
  return useMutation({
    mutationFn: AuthService.forgotPassword,
    onSuccess: (res) => {
      toast.success(res.message);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};

/**
 * Mutation for verifying forgot-password OTP → returns reset_token
 */
export const useVerifyOtpMutation = () => {
  return useMutation({
    mutationFn: AuthService.verifyOtp,
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};

/**
 * Mutation for resetting password
 */
export const useResetPasswordMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: AuthService.resetPassword,
    onSuccess: (res) => {
      toast.success(res.message);
      router.push('/login');
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};
