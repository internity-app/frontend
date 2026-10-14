import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AuthService } from '@/services/Authentication/auth.service';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/lib/toast';
import { useRouter } from 'vue-router';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { AppLocale } from '@/types/Authentication/Auth';

export const useUpdateProfileMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: AuthService.updateProfile,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};

export const useSyncLocaleMutation = () => {
  const authStore = useAuthStore();

  return useMutation({
    mutationFn: (locale: AppLocale) => AuthService.updateProfile({ locale }),
    onSuccess: (res) => {
      if (authStore.user && res.data?.locale) authStore.user.locale = res.data.locale;
    },
  });
};

export const useChangePasswordMutation = () => {
  const authStore = useAuthStore();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: AuthService.changePassword,
    onSuccess: (res) => {
      toast.success(res.message);
      authStore.clearState();
      queryClient.clear();
      router.push({ name: 'login' });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};

export const useUploadSignatureMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: AuthService.uploadSignature,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['signature'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};

export const useDeleteSignatureMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: AuthService.deleteSignature,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['signature'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};
