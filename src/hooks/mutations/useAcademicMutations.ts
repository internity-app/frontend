import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AcademicYear, AcademicYearPayload, InternshipPeriod, InternshipPeriodPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AcademicYear>, AxiosError<ApiErrorResponse>, AcademicYearPayload>({
    mutationFn: async (payload) => {
      return await academicService.createAcademicYear(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useUpdateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AcademicYear>, AxiosError<ApiErrorResponse>, { id: number | string; payload: AcademicYearPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await academicService.updateAcademicYear(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYearDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useDeleteAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await academicService.deleteAcademicYear(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useCreateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<InternshipPeriod>, AxiosError<ApiErrorResponse>, InternshipPeriodPayload>({
    mutationFn: async (payload) => {
      return await academicService.createInternshipPeriod(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}

export function useUpdateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<InternshipPeriod>, AxiosError<ApiErrorResponse>, { id: number | string; payload: InternshipPeriodPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await academicService.updateInternshipPeriod(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periodDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}

export function useDeleteInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await academicService.deleteInternshipPeriod(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}
