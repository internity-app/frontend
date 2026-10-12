import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyAssessmentService } from '@/services/Company/Assessments/assessment.service';
import type { CompanyAssessmentPayload } from '@/types/Company/Assessments/assessment';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSubmitCompanyAssessmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CompanyAssessmentPayload) => CompanyAssessmentService.submitAssessment(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-assessments'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
