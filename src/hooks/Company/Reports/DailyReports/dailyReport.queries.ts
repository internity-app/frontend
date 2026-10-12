import { useQuery } from '@tanstack/vue-query';
import { CompanyDailyReportService } from '@/services/Company/Reports/DailyReports/dailyReport.service';
import type { CompanyDailyReportFilters } from '@/types/Company/Reports/DailyReports/dailyReport';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyDailyReportsQuery = (filters: Ref<CompanyDailyReportFilters>) => {
  return useQuery({
    queryKey: ['company-reports', 'daily-reports', filters],
    queryFn: () => CompanyDailyReportService.getDailyReports(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
