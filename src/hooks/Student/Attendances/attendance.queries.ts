import { useQuery } from '@tanstack/vue-query';
import { AttendanceService } from '@/services/Student/Attendances/attendance.service';
import type { AttendanceFilterOptionsParams, AttendanceFilters } from '@/types/Student/Attendances/attendance';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useAttendancesQuery = (filters: Ref<AttendanceFilters>) => {
  return useQuery({
    queryKey: ['student-attendances', filters],
    queryFn: () => AttendanceService.getAttendances(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useAttendanceFilterOptionsQuery = (params: Ref<AttendanceFilterOptionsParams>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['student-attendances', 'filter-options', params],
    queryFn: () => AttendanceService.getFilterOptions(params.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useTodayAttendanceQuery = (placementId?: Ref<number | undefined>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['student-attendances', 'today', placementId],
    queryFn: () => AttendanceService.getToday(placementId?.value ? { internship_placement_id: placementId.value } : undefined),
    enabled,
    throwOnError: onQueryError,
  });
};

export const useAttendanceDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-attendances', 'detail', id],
    queryFn: () => AttendanceService.getAttendanceById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
