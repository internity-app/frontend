import { useMutation, useQueryClient } from "@tanstack/react-query";
import { certificateService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { SchoolCertificate, ApiErrorResponse } from "@/types";
import { GenerateCertificateInput } from "@/schemas";

export function useGenerateSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolCertificate>, AxiosError<ApiErrorResponse>, GenerateCertificateInput>({
    mutationFn: async (payload: GenerateCertificateInput) => {
      return await certificateService.generateCertificate({ ...payload, internship_placement_id: Number(payload.internship_placement_id) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
    },
  });
}

export function useSignSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolCertificate>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificateService.signSchoolCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
    },
  });
}

export function useDeleteSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificateService.deleteSchoolCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
    },
  });
}
