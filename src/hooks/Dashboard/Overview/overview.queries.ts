import { useQuery } from '@tanstack/vue-query';
import { OverviewService } from '@/services/Dashboard/Overview/overview.service';
import { toast } from '@/lib/toast';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { DashboardParams } from '@/types/Dashboard/Overview/common';

export const useDashboardQuery = (params: Ref<DashboardParams>) => {
  return useQuery({
    queryKey: ['dashboard', params],
    queryFn: () => OverviewService.getDashboard(params.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
