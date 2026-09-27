import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentsService } from "@/services/company/assessmentsService";
import { CompanyAssessment, CompanyAssessmentPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyAssessment>, AxiosError<ApiErrorResponse>, CompanyAssessmentPayload>({
    mutationFn: async (payload: CompanyAssessmentPayload) => {
      return await assessmentsService.createCompanyAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyAssessments() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeSummary() });
      toast.success("Penilaian berhasil disimpan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
