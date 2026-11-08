import { useQuery } from '@tanstack/vue-query';
import { PartnershipService } from '@/services/Company/Partnerships/partnership.service';
import type { PartnershipFilters } from '@/types/Company/Partnerships/partnership';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const usePartnershipsQuery = (filters: Ref<PartnershipFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-partnerships', filters],
    queryFn: () => PartnershipService.getPartnerships(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
