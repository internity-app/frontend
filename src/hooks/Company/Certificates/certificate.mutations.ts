import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyCertificateService } from '@/services/Company/Certificates/certificate.service';
import type { UploadCompanyCertificatePayload } from '@/types/Company/Certificates/certificate';
import type { RevokeCertificatePayload } from '@/types/School/Certificates/certificate';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useUploadCompanyCertificateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadCompanyCertificatePayload) => CompanyCertificateService.uploadCertificate(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-certificates'] });
      queryClient.invalidateQueries({ queryKey: ['student-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteCompanyCertificateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CompanyCertificateService.deleteCertificate(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-certificates'] });
      queryClient.invalidateQueries({ queryKey: ['student-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useRevokeCompanyCertificateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: RevokeCertificatePayload }) =>
      CompanyCertificateService.revokeCertificate(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-certificates'] });
      queryClient.invalidateQueries({ queryKey: ['student-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
