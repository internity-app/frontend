import { useQuery } from '@tanstack/vue-query';
import { QuestionnaireService } from '@/services/Company/Questionnaires/questionnaire.service';
import type { QuestionnaireFilters } from '@/types/Company/Questionnaires/questionnaire';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useQuestionnairesQuery = (filters: Ref<QuestionnaireFilters>) => {
  return useQuery({
    queryKey: ['company-questionnaires', filters],
    queryFn: () => QuestionnaireService.getQuestionnaires(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useQuestionnaireDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-questionnaires', 'detail', id],
    queryFn: () => QuestionnaireService.getQuestionnaireById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
