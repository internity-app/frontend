import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { Major, ClassModel } from "@/types";

export function useCreateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<Major>) => {
      const res = await academicService.createMajor(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Jurusan sekolah berhasil ditambahkan");
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
    },
  });
}

export function useUpdateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<Major> }) => {
      const res = await academicService.updateMajor(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Jurusan sekolah berhasil diperbarui");
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majorDetail(variables.id) });
    },
  });
}

export function useDeleteMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await academicService.deleteMajor(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Jurusan sekolah berhasil dihapus");
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
    },
  });
}

export function useCreateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<ClassModel>) => {
      const res = await academicService.createClass(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Kelas sekolah berhasil ditambahkan");
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
    },
  });
}

export function useUpdateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<ClassModel> }) => {
      const res = await academicService.updateClass(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Kelas sekolah berhasil diperbarui");
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classDetail(variables.id) });
    },
  });
}

export function useDeleteClassMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await academicService.deleteClass(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Kelas sekolah berhasil dihapus");
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
    },
  });
}
