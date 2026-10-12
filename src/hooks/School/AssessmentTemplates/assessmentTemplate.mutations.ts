import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AssessmentTemplateService } from '@/services/School/AssessmentTemplates/assessmentTemplate.service';
import type { AssessmentTemplatePayload } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: AssessmentTemplatePayload) => AssessmentTemplateService.createAssessmentTemplate(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessment-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<AssessmentTemplatePayload> }) => 
      AssessmentTemplateService.updateAssessmentTemplate(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessment-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => AssessmentTemplateService.deleteAssessmentTemplate(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessment-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
