import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await assessmentService.createSchoolTemplate(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template penilaian sidang berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: ["school-templates"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await assessmentService.updateSchoolTemplate(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Template penilaian sidang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["school-templates"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplateDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await assessmentService.deleteSchoolTemplate(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template penilaian sidang berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["school-templates"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
