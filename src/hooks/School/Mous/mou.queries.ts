import { useQuery, keepPreviousData } from '@tanstack/vue-query';
import { MouService } from '@/services/School/Mous/mou.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { MouFilters } from '@/types/School/Mous/mou';
import { toast } from '@/lib/toast';

export const useMousQuery = (filters: Ref<MouFilters>) => {
  return useQuery({
    queryKey: ['school-mous', 'list', filters],
    queryFn: () => MouService.getMous(filters.value),
    placeholderData: keepPreviousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useMouDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-mous', 'detail', id],
    queryFn: () => MouService.getMouById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
