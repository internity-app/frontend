import { useMutation, useQueryClient } from "@tanstack/react-query";
import { questionnaireService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { QuestionnairePayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
export function useCreateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, QuestionnairePayload>({
    mutationFn: async (payload: QuestionnairePayload) => {
      const res = await questionnaireService.createQuestionnaire(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner industri berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
    },
  });
}

export function useUpdateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: QuestionnairePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: QuestionnairePayload }) => {
      const res = await questionnaireService.updateQuestionnaire(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Kuesioner industri berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaireDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await questionnaireService.deleteQuestionnaire(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner industri berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaires() });
    },
  });
}
