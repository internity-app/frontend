import { useMutation, useQueryClient } from "@tanstack/react-query";
import { monitoringService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { StudentPayload, ApiErrorResponse, ImportBatchItem, StoreStudentOverridePayload } from "@/types";
import { AxiosResponse, AxiosError } from "axios";

export function useCreateMonitoringStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, StudentPayload>({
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

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; payload: StudentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: StudentPayload }) => {
      return await monitoringService.updateStudent(id, payload);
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

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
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
      // toast hanya sukses/gagal setelah polling job selesai di ImportStudentModal.tsx
    },
  });
}

export function useOverrideStudentScheduleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, StoreStudentOverridePayload>({
    mutationFn: async (payload: StoreStudentOverridePayload) => {
      return await monitoringService.overrideStudentSchedule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}

