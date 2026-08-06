import { useMutation, useQueryClient } from "@tanstack/react-query";
import { questionnaireService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await questionnaireService.createQuestionnaire(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner industri berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: ["company-questionnaires"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await questionnaireService.updateQuestionnaire(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Kuesioner industri berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["company-questionnaires"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyQuestionnaireDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyQuestionnaireMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await questionnaireService.deleteQuestionnaire(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner industri berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["company-questionnaires"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
