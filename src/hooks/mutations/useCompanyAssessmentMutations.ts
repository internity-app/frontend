import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { toast } from "@/lib/toast";
import { CompanyAssessment, CompanyAssessmentPayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateCompanyAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<CompanyAssessment, AxiosError<ApiErrorResponse>, CompanyAssessmentPayload>({
    mutationFn: async (payload: CompanyAssessmentPayload) => {
      const res = await assessmentService.createCompanyAssessment(payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyAssessments() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeSummary() });
      toast.success("Penilaian siswa berhasil disimpan.");
    },
  });
}
