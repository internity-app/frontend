import { AxiosResponse } from 'axios';
import { ApiErrorResponse, ImportBatchItem, Student, StudentPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { handleSyncExport } from "@/lib/export";
import { AxiosError } from "axios";
import { studentsService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Student }>, AxiosError<ApiErrorResponse>, StudentPayload>({
    mutationFn: async (payload: StudentPayload) => {
      return await studentsService.createStudent(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      toast.success("Data siswa berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Student>, AxiosError<ApiErrorResponse>, { id: number | string; payload: StudentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: StudentPayload }) => {
      return await studentsService.updateStudent(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      queryClient.invalidateQueries({ queryKey: queryKeys.studentDetail(variables.id) });
      toast.success("Data siswa berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await studentsService.deleteStudent(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      toast.success("Data siswa berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useImportStudentsMutation() {
  return useMutation<AxiosResponse<ImportBatchItem>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: async (file: File) => {
      return await studentsService.importStudents(file);
    },
    onSuccess: () => {
      toast.success("Data siswa berhasil diimpor");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDownloadStudentTemplateMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      await handleSyncExport({
        triggerExport: () => studentsService.downloadImportTemplate(),
        defaultFilename: "student_import_template.xlsx",
        successMessage: "Template impor berhasil diunduh.",
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
