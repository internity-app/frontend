import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentsService } from "@/services/company/assessmentsService";
import { CompanyAssessment, CompanyAssessmentPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateCompanyAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyAssessment>, AxiosError<ApiErrorResponse>, CompanyAssessmentPayload>({
    mutationFn: async (payload: CompanyAssessmentPayload) => {
      return await assessmentsService.createCompanyAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyAssessments() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeSummary() });
    },
  });
}
