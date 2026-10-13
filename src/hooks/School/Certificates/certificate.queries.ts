import { useQuery } from '@tanstack/vue-query';
import { CertificateService } from '@/services/School/Certificates/certificate.service';
import type { CertificateFilters } from '@/types/School/Certificates/certificate';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCertificateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-certificates', 'detail', id],
    queryFn: () => CertificateService.getCertificateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCertificatesQuery = (filters: Ref<CertificateFilters>) => {
  return useQuery({
    queryKey: ['school-certificates', filters],
    queryFn: () => CertificateService.getCertificates(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
