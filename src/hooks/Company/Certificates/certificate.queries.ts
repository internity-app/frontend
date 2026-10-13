import { useQuery } from '@tanstack/vue-query';
import { CompanyCertificateService } from '@/services/Company/Certificates/certificate.service';
import type { CompanyCertificateFilters, CompanyCertificateFilterOptionsParams } from '@/types/Company/Certificates/certificate';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useCompanyCertificatesQuery = (filters: Ref<CompanyCertificateFilters>) => {
  return useQuery({
    queryKey: ['company-certificates', filters],
    queryFn: () => CompanyCertificateService.getCertificates(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useCompanyCertificateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-certificates', 'detail', id],
    queryFn: () => CompanyCertificateService.getCertificateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};

/**
 * Dipakai juga oleh filter laporan perusahaan karena ini satu-satunya endpoint perusahaan
 * yang menyediakan tahun ajaran dan periode.
 */
export const useCompanyCertificateFilterOptionsQuery = (params: Ref<CompanyCertificateFilterOptionsParams>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-certificates', 'filter-options', params],
    queryFn: () => CompanyCertificateService.getFilterOptions(params.value),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: onQueryError,
  });
};
