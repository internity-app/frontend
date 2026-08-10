import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { toast } from "@/lib/toast";
export function useCreateCompanyAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, Record<string, unknown>>({
    mutationFn: async (payload: Record<string, unknown>) => {
      return await assessmentService.createCompanyAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyAssessments() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeSummary() });
      toast.success("Penilaian siswa berhasil disimpan.");
    },
  });
}
