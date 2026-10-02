import { useMutation, useQueryClient } from "@tanstack/react-query";
import { questionnairesService } from "@/services/company/questionnairesService";
import { queryKeys } from "@/constants/queryKeys";
import { QuestionnairePayload, ApiErrorResponse, CompanyQuestionnaire } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyQuestionnaire>, AxiosError<ApiErrorResponse>, QuestionnairePayload>({
    mutationFn: async (payload: QuestionnairePayload) => {
      return await questionnairesService.createCompanyQuestionnaire(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
      toast.success("Kuesioner berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyQuestionnaire>, AxiosError<ApiErrorResponse>, { id: number | string; payload: QuestionnairePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: QuestionnairePayload }) => {
      return await questionnairesService.updateCompanyQuestionnaire(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaireDetail(variables.id) });
      toast.success("Kuesioner berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await questionnairesService.deleteCompanyQuestionnaire(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
      toast.success("Kuesioner berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
