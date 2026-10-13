import { useQuery } from '@tanstack/vue-query';
import { SearchService } from '@/services/Search/search.service';
import { toast } from '@/lib/toast';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { GlobalSearchParams } from '@/types/Search/search';

export const useGlobalSearchQuery = (params: Ref<GlobalSearchParams>, enabled: Ref<boolean>) => {
  return useQuery({
    queryKey: ['global-search', params],
    queryFn: () => SearchService.globalSearch(params.value),
    enabled: () => enabled.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
