import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AssessmentService } from '@/services/School/Assessments/assessment.service';
import type { AssessmentPayload } from '@/types/School/Assessments/assessment';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSubmitAssessmentMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: AssessmentPayload) => AssessmentService.submitAssessment(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessments'] });
      queryClient.invalidateQueries({ queryKey: ['school-reports-assessments'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateAssessmentMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AssessmentPayload }) => 
      AssessmentService.updateAssessment(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessments'] });
      queryClient.invalidateQueries({ queryKey: ['school-reports-assessments'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
