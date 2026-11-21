import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentQuestionnaireService } from '@/services/Student/Questionnaires/questionnaire.service';
import type { SubmitQuestionnaireResponsePayload } from '@/types/Student/Questionnaires/questionnaire';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSubmitStudentQuestionnaireMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitQuestionnaireResponsePayload) => StudentQuestionnaireService.submitQuestionnaire(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-questionnaires'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateStudentQuestionnaireMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitQuestionnaireResponsePayload) => StudentQuestionnaireService.updateQuestionnaire(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-questionnaires'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
