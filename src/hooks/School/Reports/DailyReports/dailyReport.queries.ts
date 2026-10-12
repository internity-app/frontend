import { useQuery } from '@tanstack/vue-query';
import { DailyReportService } from '@/services/School/Reports/DailyReports/dailyReport.service';
import type { DailyReportFilters } from '@/types/School/Reports/DailyReports/dailyReport';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useDailyReportsQuery = (filters: Ref<DailyReportFilters>) => {
  return useQuery({
    queryKey: ['school-reports-daily-reports', filters],
    queryFn: () => DailyReportService.getDailyReports(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useDailyReportFilterOptionsQuery = (params: Ref<{ academic_year_id?: number; major_id?: number }>) => {
  return useQuery({
    queryKey: ['school-reports-daily-reports', 'filter-options', params],
    queryFn: () => DailyReportService.getFilterOptions(params.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};
