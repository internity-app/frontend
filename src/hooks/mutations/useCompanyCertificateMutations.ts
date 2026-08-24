import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { AxiosError, AxiosResponse } from "axios";
import { CompanyCertificate, ApiErrorResponse } from "@/types";

export function useCreateCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: CompanyCertificate }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload) => {
      return await certificateService.createCompanyCertificate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
    },
  });
}

export function useDeleteCompanyCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: unknown }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await certificateService.deleteCompanyCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companyCertificates() });
    },
  });
}
