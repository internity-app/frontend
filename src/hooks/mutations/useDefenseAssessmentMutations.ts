import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { SchoolAssessment, SchoolAssessmentPayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<SchoolAssessment, AxiosError<ApiErrorResponse>, SchoolAssessmentPayload>({
    mutationFn: async (payload: SchoolAssessmentPayload) => {
      const res = await assessmentService.createSchoolAssessment(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penilaian sidang berhasil disimpan");
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}

export function useUpdateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<SchoolAssessment, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolAssessmentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolAssessmentPayload }) => {
      const res = await assessmentService.updateSchoolAssessment(id, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penilaian sidang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}
