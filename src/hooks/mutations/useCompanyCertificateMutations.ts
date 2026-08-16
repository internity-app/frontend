import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { toast } from "@/lib/toast";
import { AxiosError } from "axios";
import { CompanyCertificate, ApiResponse, ApiErrorResponse } from "@/types";

export function useCreateCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<CompanyCertificate>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload) => {
      const res = await certificateService.createCompanyCertificate(payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
      toast.success("Sertifikat perusahaan berhasil diunggah.");
    },
  });
}

export function useDeleteCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await certificateService.deleteCompanyCertificate(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
      toast.success("Sertifikat berhasil dihapus.");
    },
  });
}
