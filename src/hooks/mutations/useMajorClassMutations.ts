import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Major, ClassModel } from "@/types";

export function useCreateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<Major>) => {
      const res = await academicService.createMajor(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Jurusan sekolah berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["majors"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: (_, variables) => {
      toast.success("Jurusan sekolah berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["majors"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.majorDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: () => {
      toast.success("Jurusan sekolah berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["majors"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: () => {
      toast.success("Kelas sekolah berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["classes"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: (_, variables) => {
      toast.success("Kelas sekolah berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.classDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onSuccess: () => {
      toast.success("Kelas sekolah berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["classes"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
