import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError, AxiosResponse } from "axios";
import { SchoolAssessment, ApiErrorResponse, SchoolAssessmentPayload } from "@/types";

export function useCreateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessment>, AxiosError<ApiErrorResponse>, SchoolAssessmentPayload>({
    mutationFn: async (payload: SchoolAssessmentPayload) => {
      return await assessmentService.createSchoolAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}

export function useUpdateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessment>, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolAssessmentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolAssessmentPayload }) => {
      return await assessmentService.updateSchoolAssessment(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}
