import { useMutation, useQueryClient } from "@tanstack/react-query";
import { questionnaireService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { QuestionnairePayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
export function useCreateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, QuestionnairePayload>({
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

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; payload: QuestionnairePayload }>({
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

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await questionnaireService.deleteQuestionnaire(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
    },
  });
}
