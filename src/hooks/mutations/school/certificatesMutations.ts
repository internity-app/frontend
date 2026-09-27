import { certificatesService } from "@/services/school/certificatesService";
import { AxiosResponse } from 'axios';
import { ApiErrorResponse, SchoolCertificate } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { GenerateCertificateInput } from "@/schemas";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useGenerateSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolCertificate>, AxiosError<ApiErrorResponse>, GenerateCertificateInput>({
    mutationFn: async (payload: GenerateCertificateInput) => {
      return await certificatesService.generateCertificate({ ...payload, internship_placement_id: Number(payload.internship_placement_id) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat sekolah berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useSignSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolCertificate>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificatesService.signSchoolCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat berhasil ditandatangani");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificatesService.deleteSchoolCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
