import { useMutation, useQueryClient } from "@tanstack/react-query";
import { companyService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Company } from "@/types";

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<Company>) => {
      const res = await companyService.createSchoolCompany(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Perusahaan mitra berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<Company> }) => {
      const res = await companyService.updateSchoolCompany(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data perusahaan mitra berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteSchoolCompany(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data perusahaan mitra berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
