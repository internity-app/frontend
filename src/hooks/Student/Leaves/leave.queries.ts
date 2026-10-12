import { useQuery } from '@tanstack/vue-query';
import { StudentLeaveService } from '@/services/Student/Leaves/leave.service';
import type { LeaveFilters } from '@/types/Student/Leaves/leave';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentLeavesQuery = (filters: Ref<LeaveFilters>) => {
  return useQuery({
    queryKey: ['student-leaves', filters],
    queryFn: () => StudentLeaveService.getLeaves(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useStudentLeaveDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-leaves', 'detail', id],
    queryFn: () => StudentLeaveService.getLeaveById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
