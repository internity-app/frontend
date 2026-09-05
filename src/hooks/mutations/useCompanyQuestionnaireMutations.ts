import { useMutation, useQueryClient } from "@tanstack/react-query";
import { questionnaireService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { QuestionnairePayload, SubmitQuestionnairePayload, ApiErrorResponse, CompanyQuestionnaire } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: CompanyQuestionnaire }>, AxiosError<ApiErrorResponse>, QuestionnairePayload>({
    mutationFn: async (payload: QuestionnairePayload) => {
      return await questionnaireService.createQuestionnaire(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
    },
  });
}

export function useUpdateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: CompanyQuestionnaire }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: QuestionnairePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: QuestionnairePayload }) => {
      return await questionnaireService.updateQuestionnaire(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaireDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await questionnaireService.deleteQuestionnaire(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
    },
  });
}

export function useSubmitStudentQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: CompanyQuestionnaire }>, AxiosError<ApiErrorResponse>, SubmitQuestionnairePayload>({
    mutationFn: async (payload: SubmitQuestionnairePayload) => {
      return await questionnaireService.submitStudentQuestionnaire(payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.studentQuestionnaires() });
      if (variables.company_questionnaire_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.studentQuestionnaireDetail(variables.company_questionnaire_id),
        });
      }
    },
  });
}
