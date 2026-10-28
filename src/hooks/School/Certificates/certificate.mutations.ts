import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CertificateService } from '@/services/School/Certificates/certificate.service';
import type { BatchGenerateCertificatePayload, BatchSignCertificatePayload, GenerateCertificatePayload } from '@/types/School/Certificates/certificate';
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

export const useBatchGenerateCertificatesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BatchGenerateCertificatePayload) => CertificateService.batchGenerateCertificates(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useBatchSignCertificatesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BatchSignCertificatePayload) => CertificateService.batchSignCertificates(payload),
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
