import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AssessmentService } from '@/services/School/Assessments/assessment.service';
import type { CorrectAssessmentPayload, SubmitAssessmentPayload } from '@/types/School/Assessments/assessment';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onMutationError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useSubmitAssessmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitAssessmentPayload) => AssessmentService.submitAssessment(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessments'] });
      queryClient.invalidateQueries({ queryKey: ['school-reports-assessments'] });
    },
    onError: onMutationError
  });
};

export const useCorrectAssessmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CorrectAssessmentPayload }) =>
      AssessmentService.correctAssessment(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-assessments'] });
      queryClient.invalidateQueries({ queryKey: ['school-reports-assessments'] });
    },
    onError: onMutationError
  });
};
