import { useQuery } from '@tanstack/vue-query';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import { AssessmentReportService } from '@/services/School/Reports/Assessments/assessmentReport.service';
import type {
  AssessmentReportFilters,
  AssessmentReportFilterOptionsParams,
} from '@/types/School/Reports/Assessments/assessmentReport';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useAssessmentReportQuery = (filters: Ref<AssessmentReportFilters>) => {
  return useQuery({
    queryKey: ['school-reports-assessments', filters],
    queryFn: () => AssessmentReportService.getAssessmentReport(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const useAssessmentReportDetailQuery = (placementId: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-reports-assessments', 'detail', placementId],
    queryFn: () => AssessmentReportService.getAssessmentReportDetail(placementId.value as number),
    enabled: () => !!placementId.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const useAssessmentReportFilterOptionsQuery = (params?: Ref<AssessmentReportFilterOptionsParams>) => {
  return useQuery({
    queryKey: ['school-reports-assessments', 'filter-options', params ?? 'all'],
    queryFn: () => AssessmentReportService.getFilterOptions(params?.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
