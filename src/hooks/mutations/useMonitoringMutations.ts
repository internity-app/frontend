import { useMutation, useQueryClient } from "@tanstack/react-query";
import { monitoringService, academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Student, StudentOverride, StudentPayload, ApiErrorResponse, ImportBatchItem, StoreStudentOverridePayload } from "@/types";
import { AxiosResponse, AxiosError } from "axios";
import { handleSyncExport } from "@/lib/export";

export function useCreateMonitoringStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Student }>, AxiosError<ApiErrorResponse>, StudentPayload>({
    mutationFn: async (payload: StudentPayload) => {
      return await monitoringService.createStudent(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
    },
  });
}

export function useUpdateMonitoringStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Student>, AxiosError<ApiErrorResponse>, { id: number | string; payload: StudentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: StudentPayload }) => {
      return await academicService.updateStudent(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      queryClient.invalidateQueries({ queryKey: queryKeys.studentDetail(variables.id) });
    },
  });
}

export function useDeleteMonitoringStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await monitoringService.deleteStudent(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
    },
  });
}

export function useImportStudentsMutation() {
  return useMutation<AxiosResponse<ImportBatchItem>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: async (file: File) => {
      return await monitoringService.importStudents(file);
    },
    onSuccess: () => {
    },
  });
}

export function useOverrideStudentScheduleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<StudentOverride>, AxiosError<ApiErrorResponse>, StoreStudentOverridePayload>({
    mutationFn: async (payload: StoreStudentOverridePayload) => {
      return await monitoringService.overrideStudentSchedule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}

export function useDownloadStudentTemplateMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      await handleSyncExport({
        triggerExport: () => monitoringService.downloadImportTemplate(),
        defaultFilename: "student_import_template.xlsx",
        successMessage: "Template impor berhasil diunduh.",
      });
    },
  });
}

