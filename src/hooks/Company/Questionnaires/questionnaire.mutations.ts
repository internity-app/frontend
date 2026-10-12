import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { QuestionnaireService } from '@/services/Company/Questionnaires/questionnaire.service';
import type { QuestionnairePayload } from '@/types/Company/Questionnaires/questionnaire';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateQuestionnaireMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: QuestionnairePayload) => QuestionnaireService.createQuestionnaire(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-questionnaires'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateQuestionnaireMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<QuestionnairePayload> }) =>
      QuestionnaireService.updateQuestionnaire(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-questionnaires'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteQuestionnaireMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => QuestionnaireService.deleteQuestionnaire(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-questionnaires'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
