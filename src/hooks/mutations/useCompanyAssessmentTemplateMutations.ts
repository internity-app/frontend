import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await assessmentService.createCompanyTemplate(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template evaluasi industri berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: ["company-templates"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await assessmentService.updateCompanyTemplate(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Template evaluasi industri berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["company-templates"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyTemplateDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await assessmentService.deleteCompanyTemplate(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Template evaluasi industri berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["company-templates"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
