import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { SchoolAssessmentTemplate, SchoolAssessmentTemplatePayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<SchoolAssessmentTemplate, AxiosError<ApiErrorResponse>, SchoolAssessmentTemplatePayload>({
    mutationFn: async (payload: SchoolAssessmentTemplatePayload) => {
      const res = await assessmentService.createSchoolTemplate(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template penilaian sidang berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}

export function useUpdateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<SchoolAssessmentTemplate, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolAssessmentTemplatePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolAssessmentTemplatePayload }) => {
      const res = await assessmentService.updateSchoolTemplate(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Template penilaian sidang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplateDetail(variables.id) });
    },
  });
}

export function useDeleteSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await assessmentService.deleteSchoolTemplate(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template penilaian sidang berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}
