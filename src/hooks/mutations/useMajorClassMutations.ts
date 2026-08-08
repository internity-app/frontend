import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { Major, ClassModel, CreateMajorPayload, UpdateMajorPayload, CreateClassPayload, UpdateClassPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, CreateMajorPayload>({
    mutationFn: async (payload) => {
      const res = await academicService.createMajor(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Jurusan sekolah berhasil ditambahkan");
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useUpdateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateMajorPayload }>({
    mutationFn: async ({ id, payload }) => {
      const res = await academicService.updateMajor(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Jurusan sekolah berhasil diperbarui");
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majorDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useDeleteMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await academicService.deleteMajor(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Jurusan sekolah berhasil dihapus");
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useCreateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, CreateClassPayload>({
    mutationFn: async (payload) => {
      const res = await academicService.createClass(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Kelas sekolah berhasil ditambahkan");
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useUpdateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateClassPayload }>({
    mutationFn: async ({ id, payload }) => {
      const res = await academicService.updateClass(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Kelas sekolah berhasil diperbarui");
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useDeleteClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await academicService.deleteClass(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Kelas sekolah berhasil dihapus");
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}
