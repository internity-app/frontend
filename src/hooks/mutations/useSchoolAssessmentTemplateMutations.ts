import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
export function useCreateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, Record<string, unknown>>({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await assessmentService.createSchoolTemplate(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template penilaian sidang berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}

export function useUpdateSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; payload: Record<string, unknown> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await assessmentService.updateSchoolTemplate(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Template penilaian sidang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplateDetail(variables.id) });
    },
  });
}

export function useDeleteSchoolTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await assessmentService.deleteSchoolTemplate(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template penilaian sidang berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolTemplates() });
    },
  });
}
