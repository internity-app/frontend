import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyAssessmentTemplateService } from '@/services/Company/AssessmentTemplates/assessmentTemplate.service';
import type {
  CompanyAssessmentTemplatePayload,
  UpdateCompanyAssessmentTemplatePayload
} from '@/types/Company/AssessmentTemplates/assessmentTemplate';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateCompanyAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CompanyAssessmentTemplatePayload) => CompanyAssessmentTemplateService.createTemplate(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-assessment-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateCompanyAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateCompanyAssessmentTemplatePayload }) =>
      CompanyAssessmentTemplateService.updateTemplate(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-assessment-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteCompanyAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CompanyAssessmentTemplateService.deleteTemplate(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-assessment-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
