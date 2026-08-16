import { useMutation, useQueryClient } from "@tanstack/react-query";
import { certificateService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { AxiosError } from "axios";
import { SchoolCertificate, ApiErrorResponse } from "@/types";
import { GenerateCertificateInput } from "@/schemas";

export function useGenerateSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<SchoolCertificate, AxiosError<ApiErrorResponse>, GenerateCertificateInput>({
    mutationFn: async (payload: GenerateCertificateInput) => {
      const res = await certificateService.generateCertificate(payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat kelulusan sekolah berhasil diterbitkan.");
    },
  });
}

export function useSignSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<SchoolCertificate, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await certificateService.signSchoolCertificate(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat berhasil ditandatangani secara digital.");
    },
  });
}

export function useDeleteSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await certificateService.deleteSchoolCertificate(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat sekolah berhasil dihapus.");
    },
  });
}
