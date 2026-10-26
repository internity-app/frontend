import { useQuery } from '@tanstack/vue-query';
import { PlacementProposalService } from '@/services/School/PlacementProposals/placementProposal.service';
import type { PlacementProposalFilters } from '@/types/School/PlacementProposals/placementProposal';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const usePlacementProposalsQuery = (filters: Ref<PlacementProposalFilters>) => {
  return useQuery({
    queryKey: ['school-placement-proposals', filters],
    queryFn: () => PlacementProposalService.getProposals(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlacementProposalDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-placement-proposals', 'detail', id],
    queryFn: () => PlacementProposalService.getProposalById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
