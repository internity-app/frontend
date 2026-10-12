import { useQuery } from '@tanstack/vue-query';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import { AssessmentReportService } from '@/services/School/Reports/Assessments/assessmentReport.service';
import { GradeRuleService } from '@/services/School/GradeRules/gradeRule.service';
import type { AssessmentReportFilters } from '@/types/School/Reports/Assessments/assessmentReport';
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

// Opsi predikat berasal dari aturan nilai sekolah (butuh permission grade-rules:read)
export const useAssessmentPredicateOptionsQuery = (enabled: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-grade-rules', 'predicate-options'],
    queryFn: () => GradeRuleService.getGradeRules(),
    enabled: () => enabled.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
