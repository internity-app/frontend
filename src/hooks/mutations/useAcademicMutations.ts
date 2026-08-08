import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { CreateAcademicYearPayload, UpdateAcademicYearPayload, InternshipPeriodPayload } from "@/types";

export function useCreateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, CreateAcademicYearPayload>({
    mutationFn: (payload) => academicService.createAcademicYear(payload),
    onSuccess: () => {
      toast.success("Tahun ajaran baru berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useUpdateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; payload: UpdateAcademicYearPayload }>({
    mutationFn: ({ id, payload }) =>
      academicService.updateAcademicYear(id, payload),
    onSuccess: () => {
      toast.success("Tahun ajaran berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useDeleteAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: (id) => academicService.deleteAcademicYear(id),
    onSuccess: () => {
      toast.success("Tahun ajaran berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
    },
  });
}

export function useCreateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, InternshipPeriodPayload>({
    mutationFn: (payload) => academicService.createInternshipPeriod(payload),
    onSuccess: () => {
      toast.success("Periode PKL baru berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}

export function useUpdateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; payload: InternshipPeriodPayload }>({
    mutationFn: ({ id, payload }) =>
      academicService.updateInternshipPeriod(id, payload),
    onSuccess: () => {
      toast.success("Periode PKL berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}

export function useDeleteInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: (id) => academicService.deleteInternshipPeriod(id),
    onSuccess: () => {
      toast.success("Periode PKL berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
    },
  });
}
