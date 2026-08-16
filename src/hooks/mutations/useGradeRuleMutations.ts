import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services/assessmentService";
import { GradeRule, GradeRulePayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { queryKeys } from "@/constants/queryKeys";

export function useCreateGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<GradeRule>, AxiosError<ApiErrorResponse>, GradeRulePayload>({
    mutationFn: async (payload) => {
      return await assessmentService.createGradeRule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
    },
  });
}

export function useUpdateGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<GradeRule>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GradeRulePayload> }>({
    mutationFn: async ({ id, payload }) => {
      return await assessmentService.updateGradeRule(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRuleDetail(variables.id) });
    },
  });
}

export function useDeleteGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await assessmentService.deleteGradeRule(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
    },
  });
}
