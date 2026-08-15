import { useMutation, useQueryClient } from "@tanstack/react-query";
import { studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { StudentPayload, ApiErrorResponse, ImportBatchItem, StoreStudentOverridePayload } from "@/types";
import { AxiosError } from "axios";

export function useCreateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, StudentPayload>({
    mutationFn: async (payload: StudentPayload) => {
      const res = await studentService.createStudent(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data siswa berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
    },
  });
}

export function useUpdateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: StudentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: StudentPayload }) => {
      const res = await studentService.updateStudent(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data siswa berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      queryClient.invalidateQueries({ queryKey: queryKeys.studentDetail(variables.id) });
    },
  });
}

export function useDeleteStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await studentService.deleteStudent(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data siswa berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
    },
  });
}

export function useImportStudentsMutation() {
  return useMutation<{ data: ImportBatchItem }, AxiosError<ApiErrorResponse>, File>({
    mutationFn: async (file: File) => {
      const res = await studentService.importStudents(file);
      return res.data;
    },
    onSuccess: () => {
      // toast hanya sukses/gagal setelah polling job selesai di ImportStudentModal.tsx
    },
  });
}

export function useOverrideStudentScheduleMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, StoreStudentOverridePayload>({
    mutationFn: async (payload: StoreStudentOverridePayload) => {
      const res = await studentService.overrideStudentSchedule(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Jadwal harian siswa berhasil diperbarui (override).");
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}

