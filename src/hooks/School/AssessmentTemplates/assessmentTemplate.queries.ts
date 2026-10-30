import { useQuery } from '@tanstack/vue-query';
import { AssessmentTemplateService } from '@/services/School/AssessmentTemplates/assessmentTemplate.service';
import type { AssessmentTemplateFilters } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useAssessmentTemplatesQuery = (filters: Ref<AssessmentTemplateFilters>) => {
  return useQuery({
    queryKey: ['school-assessment-templates', filters],
    queryFn: () => AssessmentTemplateService.getAssessmentTemplates(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAssessmentTemplateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-assessment-templates', 'detail', id],
    queryFn: () => AssessmentTemplateService.getAssessmentTemplateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAssessmentTemplateFormOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-assessment-templates', 'form-options'],
    queryFn: () => AssessmentTemplateService.getFormOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
