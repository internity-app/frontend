import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services/assessmentService";
import { GradeRule, GradeRulePayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useCreateGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<GradeRule, AxiosError<ApiErrorResponse>, GradeRulePayload>({
    mutationFn: async (payload) => {
      const res = await assessmentService.createGradeRule(payload);
      return res.data as GradeRule;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
      toast.success("Aturan predikat berhasil ditambahkan.");
    },
  });
}

export function useUpdateGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<GradeRule, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GradeRulePayload> }>({
    mutationFn: async ({ id, payload }) => {
      const res = await assessmentService.updateGradeRule(id, payload);
      return res.data as GradeRule;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRuleDetail(variables.id) });
      toast.success("Aturan predikat berhasil diperbarui.");
    },
  });
}

export function useDeleteGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<void, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      await assessmentService.deleteGradeRule(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
      toast.success("Aturan predikat berhasil dihapus.");
    },
  });
}
