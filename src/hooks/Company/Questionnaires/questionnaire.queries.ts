import { useQuery } from '@tanstack/vue-query';
import { QuestionnaireService } from '@/services/Company/Questionnaires/questionnaire.service';
import type { QuestionnaireFilters, QuestionnaireRespondentFilters } from '@/types/Company/Questionnaires/questionnaire';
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

export const useQuestionnaireRespondentsQuery = (id: Ref<number | null>, filters: Ref<QuestionnaireRespondentFilters>) => {
  return useQuery({
    queryKey: ['company-questionnaires', 'respondents', id, filters],
    queryFn: () => QuestionnaireService.getRespondents(id.value as number, filters.value),
    enabled: () => !!id.value,
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useQuestionnaireReportQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-questionnaires', 'report', id],
    queryFn: () => QuestionnaireService.getReport(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useQuestionnaireResponseDetailQuery = (id: Ref<number | null>, responseId: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-questionnaires', 'response-detail', id, responseId],
    queryFn: () => QuestionnaireService.getResponseDetail(id.value as number, responseId.value as number),
    enabled: () => !!id.value && !!responseId.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
