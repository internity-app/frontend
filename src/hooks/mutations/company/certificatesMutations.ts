import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { certificatesService } from "@/services/company/certificatesService";
import { AxiosError, AxiosResponse } from "axios";
import { CompanyCertificate, ApiErrorResponse } from "@/types";

export function useCreateCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyCertificate>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload) => {
      return await certificatesService.createCompanyCertificate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
    },
  });
}

export function useDeleteCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await certificatesService.deleteCompanyCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
    },
  });
}
