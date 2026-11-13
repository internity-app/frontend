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

export const useStudentQuestionnaireDetailQuery = (id: Ref<number | null>, placementId: Ref<number | undefined>) => {
  return useQuery({
    queryKey: ['student-questionnaires', 'detail', id, placementId],
    queryFn: () => StudentQuestionnaireService.getQuestionnaireById(id.value as number, placementId.value ? { internship_placement_id: placementId.value } : undefined),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
