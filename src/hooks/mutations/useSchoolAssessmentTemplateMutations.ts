import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolAssessmentTemplate, SchoolAssessmentTemplatePayload, ApiErrorResponse } from "@/types";
import { AxiosResponse, AxiosError } from "axios";

export function useCreateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessmentTemplate>, AxiosError<ApiErrorResponse>, SchoolAssessmentTemplatePayload>({
    mutationFn: async (payload: SchoolAssessmentTemplatePayload) => {
      return await assessmentService.createSchoolTemplate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}

export function useUpdateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessmentTemplate>, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolAssessmentTemplatePayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolAssessmentTemplatePayload }) => {
      return await assessmentService.updateSchoolTemplate(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplateDetail(variables.id) });
    },
  });
}

export function useDeleteSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await assessmentService.deleteSchoolTemplate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}
