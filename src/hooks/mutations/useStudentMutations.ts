import { useMutation, useQueryClient } from "@tanstack/react-query";
import { studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { CreateStudentPayload, UpdateStudentPayload, ApiErrorResponse, ImportBatchItem } from "@/types";
import { AxiosError } from "axios";

export function useCreateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, CreateStudentPayload>({
    mutationFn: async (payload: CreateStudentPayload) => {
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

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateStudentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateStudentPayload }) => {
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
  const queryClient = useQueryClient();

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
