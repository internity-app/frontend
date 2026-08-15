import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { AcademicYearPayload, InternshipPeriodPayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, AcademicYearPayload>({
    mutationFn: async (payload) => {
      const res = await academicService.createAcademicYear(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Tahun ajaran baru berhasil ditambahkan.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useUpdateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: AcademicYearPayload }>({
    mutationFn: async ({ id, payload }) => {
      const res = await academicService.updateAcademicYear(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Tahun ajaran berhasil diperbarui.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYearDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useDeleteAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await academicService.deleteAcademicYear(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Tahun ajaran berhasil dihapus.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useCreateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, InternshipPeriodPayload>({
    mutationFn: async (payload) => {
      const res = await academicService.createInternshipPeriod(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Periode PKL baru berhasil ditambahkan.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}

export function useUpdateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: InternshipPeriodPayload }>({
    mutationFn: async ({ id, payload }) => {
      const res = await academicService.updateInternshipPeriod(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Periode PKL berhasil diperbarui.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periodDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}

export function useDeleteInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await academicService.deleteInternshipPeriod(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Periode PKL berhasil dihapus.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}
