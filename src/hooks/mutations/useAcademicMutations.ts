import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => academicService.createAcademicYear(payload),
    onSuccess: () => {
      toast.success("Tahun ajaran baru berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) =>
      academicService.updateAcademicYear(id, payload),
    onSuccess: () => {
      toast.success("Tahun ajaran berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => academicService.deleteAcademicYear(id),
    onSuccess: () => {
      toast.success("Tahun ajaran berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useCreateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => academicService.createInternshipPeriod(payload),
    onSuccess: () => {
      toast.success("Periode PKL baru berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: ["internship-periods"] });
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) =>
      academicService.updateInternshipPeriod(id, payload),
    onSuccess: () => {
      toast.success("Periode PKL berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: ["internship-periods"] });
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => academicService.deleteInternshipPeriod(id),
    onSuccess: () => {
      toast.success("Periode PKL berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: ["internship-periods"] });
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
