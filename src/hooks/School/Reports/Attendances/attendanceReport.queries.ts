import { useQuery } from '@tanstack/vue-query';
import { AttendanceReportService } from '@/services/School/Reports/Attendances/attendanceReport.service';
import type {
  AttendanceReportFilters,
  AttendanceReportFilterOptionsParams,
} from '@/types/School/Reports/Attendances/attendanceReport';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useAttendanceReportsQuery = (filters: Ref<AttendanceReportFilters>) => {
  return useQuery({
    queryKey: ['school-reports', 'attendances', filters],
    queryFn: () => AttendanceReportService.getAttendanceReports(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useAttendanceReportFilterOptionsQuery = (
  params: Ref<AttendanceReportFilterOptionsParams>,
  enabled?: Ref<boolean>
) => {
  return useQuery({
    queryKey: ['school-reports', 'attendances', 'filter-options', params],
    queryFn: () => AttendanceReportService.getFilterOptions(params.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};
