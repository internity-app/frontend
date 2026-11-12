import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CertificateService } from '@/services/School/Certificates/certificate.service';
import type { BulkGenerateCertificatePayload, BulkSignCertificatePayload, GenerateCertificatePayload } from '@/types/School/Certificates/certificate';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useGenerateCertificateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: GenerateCertificatePayload) => CertificateService.generateCertificate(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useBulkGenerateCertificatesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkGenerateCertificatePayload) => CertificateService.bulkGenerateCertificates(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useBulkSignCertificatesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkSignCertificatePayload) => CertificateService.bulkSignCertificates(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useSignCertificateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CertificateService.signCertificate(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteCertificateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CertificateService.deleteCertificate(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
