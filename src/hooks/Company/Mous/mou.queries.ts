import { useQuery } from '@tanstack/vue-query';
import { CompanyMouService } from '@/services/Company/Mous/mou.service';
import type { CompanyMouFilters } from '@/types/Company/Mous/mou';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyMousQuery = (filters: Ref<CompanyMouFilters>) => {
  return useQuery({
    queryKey: ['company-mous', filters],
    queryFn: () => CompanyMouService.getMous(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyMouDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-mous', 'detail', id],
    queryFn: () => CompanyMouService.getMouById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
