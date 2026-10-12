import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AuthService } from '@/services/Authentication/auth.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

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

export const useChangePasswordMutation = () => {
  return useMutation({
    mutationFn: AuthService.changePassword,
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
