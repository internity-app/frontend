import { useMutation } from '@tanstack/vue-query';
import { useRouter } from 'vue-router';
import { CompanyActivationService } from '@/services/Authentication/companyActivation.service';
import type { ActivateCompanyPayload } from '@/types/Authentication/companyActivation';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useActivateCompanyMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: ({ token, payload }: { token: string; payload: ActivateCompanyPayload }) =>
      CompanyActivationService.activateCompany(token, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      router.push({ name: 'login' });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};
