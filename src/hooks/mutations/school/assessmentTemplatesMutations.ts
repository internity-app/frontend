import { assessmentTemplatesService } from "@/services/school/assessmentTemplatesService";
import { AxiosResponse } from 'axios';
import { ApiErrorResponse, GradeRule, GradeRulePayload, SchoolAssessmentTemplate, SchoolAssessmentTemplatePayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";

export function useCreateGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<GradeRule>, AxiosError<ApiErrorResponse>, GradeRulePayload>({
    mutationFn: async (payload) => {
      return await assessmentTemplatesService.createGradeRule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
    },
  });
}

export function useUpdateGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<GradeRule>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GradeRulePayload> }>({
    mutationFn: async ({ id, payload }) => {
      return await assessmentTemplatesService.updateGradeRule(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRuleDetail(variables.id) });
    },
  });
}

export function useDeleteGradeRuleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await assessmentTemplatesService.deleteGradeRule(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gradeRules() });
    },
  });
}

export function useCreateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessmentTemplate>, AxiosError<ApiErrorResponse>, SchoolAssessmentTemplatePayload>({
    mutationFn: async (payload: SchoolAssessmentTemplatePayload) => {
      return await assessmentTemplatesService.createSchoolTemplate(payload);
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
      return await assessmentTemplatesService.updateSchoolTemplate(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplateDetail(variables.id) });
    },
  });
}

export function useDeleteSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await assessmentTemplatesService.deleteSchoolTemplate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}

