import { useQuery } from '@tanstack/vue-query';
import { FollowUpService } from '@/services/School/FollowUps/followUp.service';
import type { FollowUpFilters } from '@/types/School/FollowUps/followUp';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useFollowUpsQuery = (filters: Ref<FollowUpFilters>) => {
  return useQuery({
    queryKey: ['school-follow-ups', filters],
    queryFn: () => FollowUpService.getFollowUps(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useFollowUpDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-follow-ups', 'detail', id],
    queryFn: () => FollowUpService.getFollowUpById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useFollowUpFilterOptionsQuery = () => {
  return useQuery({
    queryKey: ['school-follow-ups', 'filter-options'],
    queryFn: () => FollowUpService.getFilterOptions(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
