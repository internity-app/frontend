import { useQuery } from '@tanstack/vue-query';
import { LoginHistoryService } from '@/services/System/LoginHistories/loginHistory.service';
import type { LoginHistoryFilters } from '@/types/System/LoginHistories/loginHistory';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useLoginHistoriesQuery = (filters: Ref<LoginHistoryFilters> | LoginHistoryFilters) => {
  return useQuery({
    queryKey: ['loginHistories', filters],
    queryFn: () => LoginHistoryService.getLoginHistories(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
