import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
export function useCreateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, Record<string, unknown>>({
    mutationFn: async (payload: Record<string, unknown>) => {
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

  return useMutation<unknown, Error, { id: number; payload: Record<string, unknown> }>({
    mutationFn: async ({ id, payload }: { id: number; payload: Record<string, unknown> }) => {
      const res = await assessmentService.updateSchoolAssessment(id, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penilaian sidang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}
