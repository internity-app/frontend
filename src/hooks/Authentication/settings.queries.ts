import { useQuery } from '@tanstack/vue-query';
import { AuthService } from '@/services/Authentication/auth.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useMasterSignatureQuery = () => {
  return useQuery({
    queryKey: ['signature'],
    queryFn: async () => {
      try {
        const res = await AuthService.getSignature();
        return res.data?.signature_url || null;
      } catch (error) {
        const err = error as AxiosError;
        // Handle 404 naturally since user might not have a signature
        if (err.response?.status === 404) return null;
        throw error;
      }
    },
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
