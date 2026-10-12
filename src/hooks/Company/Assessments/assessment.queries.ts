import { useQuery } from '@tanstack/vue-query';
import { CompanyAssessmentService } from '@/services/Company/Assessments/assessment.service';
import type { CompanyAssessmentFilters } from '@/types/Company/Assessments/assessment';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyAssessmentsQuery = (filters: Ref<CompanyAssessmentFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-assessments', filters],
    queryFn: () => CompanyAssessmentService.getAssessments(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyAssessmentDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-assessments', 'detail', id],
    queryFn: () => CompanyAssessmentService.getAssessmentById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyAssessmentFilterOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-assessments', 'filter-options'],
    queryFn: () => CompanyAssessmentService.getFilterOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyAssessmentTemplateQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-assessments', 'template', id],
    queryFn: () => CompanyAssessmentService.getTemplateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
