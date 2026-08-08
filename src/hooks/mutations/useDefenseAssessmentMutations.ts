import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await assessmentService.createSchoolAssessment(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penilaian sidang berhasil disimpan");
      queryClient.invalidateQueries({ queryKey: ["assessments", "defense"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Record<string, unknown> }) => {
      const res = await assessmentService.updateSchoolAssessment(id, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penilaian sidang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["assessments", "defense"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
