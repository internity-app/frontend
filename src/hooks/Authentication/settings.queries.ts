import { useQuery } from '@tanstack/vue-query';
import { AuthService } from '@/services/Authentication/auth.service';
import { toast } from '@/lib/toast';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const masterSignatureQuery = {
  queryKey: ['signature'] as const,
  queryFn: async () => {
    try {
      const res = await AuthService.getSignature();
      return res.data?.file_path || null;
    } catch (error) {
      const err = error as AxiosError;
      if (err.response?.status === 404) return null;
      throw error;
    }
  },
};

export const useMasterSignatureQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    ...masterSignatureQuery,
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
