import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { toast } from "@/lib/toast";
export function useCreateCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, FormData>({
    mutationFn: async (payload: FormData) => {
      return await certificateService.createCompanyCertificate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
      toast.success("Sertifikat perusahaan berhasil diunggah.");
    },
  });
}

export function useDeleteCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificateService.deleteCompanyCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
      toast.success("Sertifikat berhasil dihapus.");
    },
  });
}
