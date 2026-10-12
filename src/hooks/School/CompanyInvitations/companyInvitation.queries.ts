import { useQuery } from '@tanstack/vue-query';
import { CompanyInvitationService } from '@/services/School/CompanyInvitations/companyInvitation.service';
import type { CompanyInvitationFilters } from '@/types/School/CompanyInvitations/companyInvitation';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyInvitationsQuery = (filters: Ref<CompanyInvitationFilters>) => {
  return useQuery({
    queryKey: ['school-company-invitations', filters],
    queryFn: () => CompanyInvitationService.getInvitations(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
