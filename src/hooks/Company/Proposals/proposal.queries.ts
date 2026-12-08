import { useQuery } from '@tanstack/vue-query';
import { CompanyProposalService } from '@/services/Company/Proposals/proposal.service';
import type { CompanyProposalFilters } from '@/types/Company/Proposals/proposal';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyProposalsQuery = (filters: Ref<CompanyProposalFilters>) => {
  return useQuery({
    queryKey: ['company-proposals', filters],
    queryFn: () => CompanyProposalService.getProposals(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyProposalFilterOptionsQuery = () => {
  return useQuery({
    queryKey: ['company-proposals', 'filter-options'],
    queryFn: () => CompanyProposalService.getFilterOptions(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyProposalDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-proposals', 'detail', id],
    queryFn: () => CompanyProposalService.getProposalById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
