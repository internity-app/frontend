import { useQuery } from '@tanstack/vue-query';
import { CompanyActivationService } from '@/services/Authentication/companyActivation.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useVerifyCompanyInvitationQuery = (token: Ref<string>) => {
  return useQuery({
    queryKey: ['company-invitation-verify', token],
    queryFn: () => CompanyActivationService.verifyInvitation(token.value),
    enabled: () => token.value !== '',
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
