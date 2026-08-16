import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";
import { CompanyAssessment, CompanyAssessmentPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateCompanyAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyAssessment>, AxiosError<ApiErrorResponse>, CompanyAssessmentPayload>({
    mutationFn: async (payload: CompanyAssessmentPayload) => {
      return await assessmentService.createCompanyAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyAssessments() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeSummary() });
    },
  });
}
