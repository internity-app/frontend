import { useQuery } from '@tanstack/vue-query';
import { CompanyAssessmentTemplateService } from '@/services/Company/AssessmentTemplates/assessmentTemplate.service';
import type { CompanyAssessmentTemplateFilters } from '@/types/Company/AssessmentTemplates/assessmentTemplate';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCompanyAssessmentTemplatesQuery = (filters: Ref<CompanyAssessmentTemplateFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-assessment-templates', filters],
    queryFn: () => CompanyAssessmentTemplateService.getTemplates(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyAssessmentTemplateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-assessment-templates', 'detail', id],
    queryFn: () => CompanyAssessmentTemplateService.getTemplateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
