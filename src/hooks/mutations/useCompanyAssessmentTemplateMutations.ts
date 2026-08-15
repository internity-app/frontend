import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { CompanyAssessmentTemplate, CompanyAssessmentTemplatePayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateCompanyTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<CompanyAssessmentTemplate, AxiosError<ApiErrorResponse>, CompanyAssessmentTemplatePayload>({
    mutationFn: async (payload: CompanyAssessmentTemplatePayload) => {
      const res = await assessmentService.createCompanyTemplate(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template evaluasi industri berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplates() });
    },
  });
}

export function useUpdateCompanyTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<CompanyAssessmentTemplate, AxiosError<ApiErrorResponse>, { id: number | string; payload: CompanyAssessmentTemplatePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: CompanyAssessmentTemplatePayload }) => {
      const res = await assessmentService.updateCompanyTemplate(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Template evaluasi industri berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplates() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplateDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await assessmentService.deleteCompanyTemplate(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template evaluasi industri berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplates() });
    },
  });
}
