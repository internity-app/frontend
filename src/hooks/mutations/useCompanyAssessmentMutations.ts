import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      return await assessmentService.createCompanyAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      queryClient.invalidateQueries({ queryKey: ["grade-summary"] });
      toast.success("Penilaian siswa berhasil disimpan.");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
