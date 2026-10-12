import { useQuery } from '@tanstack/vue-query';
import { StudentQuestionnaireService } from '@/services/Student/Questionnaires/questionnaire.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentQuestionnairesQuery = () => {
  return useQuery({
    queryKey: ['student-questionnaires'],
    queryFn: () => StudentQuestionnaireService.getQuestionnaires(),
    throwOnError: onQueryError,
  });
};

export const useStudentQuestionnaireDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-questionnaires', 'detail', id],
    queryFn: () => StudentQuestionnaireService.getQuestionnaireById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
