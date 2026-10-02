import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentTemplatesService } from "@/services/company/assessmentTemplatesService";
import { queryKeys } from "@/constants/queryKeys";
import { CompanyAssessmentTemplate, CompanyAssessmentTemplatePayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyAssessmentTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyAssessmentTemplate>, AxiosError<ApiErrorResponse>, CompanyAssessmentTemplatePayload>({
    mutationFn: async (payload: CompanyAssessmentTemplatePayload) => {
      return await assessmentTemplatesService.createCompanyAssessmentTemplate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplates() });
      toast.success("Format penilaian berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyAssessmentTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyAssessmentTemplate>, AxiosError<ApiErrorResponse>, { id: number | string; payload: CompanyAssessmentTemplatePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: CompanyAssessmentTemplatePayload }) => {
      return await assessmentTemplatesService.updateCompanyAssessmentTemplate(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplates() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplateDetail(variables.id) });
      toast.success("Format penilaian berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyAssessmentTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await assessmentTemplatesService.deleteCompanyAssessmentTemplate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplates() });
      toast.success("Format penilaian berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
