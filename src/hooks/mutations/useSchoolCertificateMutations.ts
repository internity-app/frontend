import { useMutation, useQueryClient } from "@tanstack/react-query";
import { certificateService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useGenerateSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, Record<string, unknown>>({
    mutationFn: async (payload: Record<string, unknown>) => {
      return await certificateService.generateCertificate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat kelulusan sekolah berhasil diterbitkan.");
    },
  });
}

export function useSignSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificateService.signSchoolCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat berhasil ditandatangani secara digital.");
    },
  });
}

export function useDeleteSchoolCertificateMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: async (id: number | string) => {
      return await certificateService.deleteSchoolCertificate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolCertificates() });
      toast.success("Sertifikat sekolah berhasil dihapus.");
    },
  });
}
