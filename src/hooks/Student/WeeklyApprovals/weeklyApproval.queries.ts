import { useQuery } from '@tanstack/vue-query';
import { WeeklyApprovalService } from '@/services/Student/WeeklyApprovals/weeklyApproval.service';
import type { WeeklyApprovalFilterOptionsParams, WeeklyApprovalFilters } from '@/types/Student/WeeklyApprovals/weeklyApproval';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useWeeklyApprovalsQuery = (filters: Ref<WeeklyApprovalFilters>) => {
  return useQuery({
    queryKey: ['student-weekly-approvals', filters],
    queryFn: () => WeeklyApprovalService.getWeeklyApprovals(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useWeeklyApprovalFilterOptionsQuery = (params: Ref<WeeklyApprovalFilterOptionsParams>) => {
  return useQuery({
    queryKey: ['student-weekly-approvals', 'filter-options', params],
    queryFn: () => WeeklyApprovalService.getFilterOptions(params.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

// Di bawah prefix list agar ikut ter-invalidate setelah tanda tangan
export const useWeeklyApprovalDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-weekly-approvals', 'detail', id],
    queryFn: () => WeeklyApprovalService.getWeeklyApprovalById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
