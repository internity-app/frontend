import { useQuery } from '@tanstack/vue-query';
import { StudentDailyReportService } from '@/services/Student/DailyReports/dailyReport.service';
import type { DailyReportFilters } from '@/types/Student/DailyReports/dailyReport';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentDailyReportsQuery = (filters: Ref<DailyReportFilters>) => {
  return useQuery({
    queryKey: ['student-daily-reports', filters],
    queryFn: () => StudentDailyReportService.getDailyReports(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useStudentDailyReportDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-daily-reports', 'detail', id],
    queryFn: () => StudentDailyReportService.getDailyReportById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
