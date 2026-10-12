import { useQuery } from '@tanstack/vue-query';
import { CompanyAttendanceReportService } from '@/services/Company/Reports/Attendances/attendanceReport.service';
import type { CompanyAttendanceReportFilters } from '@/types/Company/Reports/Attendances/attendanceReport';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyAttendanceReportsQuery = (filters: Ref<CompanyAttendanceReportFilters>) => {
  return useQuery({
    queryKey: ['company-reports', 'attendances', filters],
    queryFn: () => CompanyAttendanceReportService.getAttendanceReports(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
